'use strict';

/**
 * CloudWise Auto Scaling Simulator — deterministic, rule-based.
 *
 * Model:
 *  - Traffic is generated per time step from a pattern:
 *      steady   → constant base
 *      diurnal  → cosine wave peaking at 14:00 between base and peak
 *      growth   → linear ramp base → peak across the horizon
 *      spiky    → low baseline + deterministic random spikes (seeded PRNG)
 *  - Desired instances = ceil(rps x (1 + headroom%) / rpsPerInstance),
 *    clamped to [min, max] — the same clamp a real ASG applies.
 *  - Scale-down is delayed by a cooldown to avoid flapping (like real ASGs).
 *  - Requests above capacity are unserved → SLA breaches and error rate.
 *  - Cost integrates instances x hourly over every interval.
 */

const { ValidationError, num, oneOf, round, clamp } = require('./validate');
const { pricingConfig } = require('./pricing');

const PATTERNS = {
  steady: 'Constant traffic',
  diurnal: 'Daily cycle (peak at 14:00)',
  growth: 'Linear growth over the horizon',
  spiky: 'Random spikes (viral/flash-sale)',
};

/** Deterministic PRNG so simulations are reproducible & shareable. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fmtClock(minutes) {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function validateScalingInput(raw) {
  const errors = {};
  const safe = (fn) => {
    try {
      return fn();
    } catch (e) {
      if (e instanceof ValidationError) {
        Object.assign(errors, e.fields);
        return undefined;
      }
      throw e;
    }
  };

  const input = {
    pattern: safe(() => oneOf(raw.pattern, 'pattern', Object.keys(PATTERNS), 'diurnal')),
    baseRps: safe(() => num(raw.baseRps, 'baseRps', { min: 1, max: 1000000 })),
    peakRps: safe(() => num(raw.peakRps, 'peakRps', { min: 1, max: 1000000 })),
    durationHours: safe(() => num(raw.durationHours, 'durationHours', { min: 1, max: 72, integer: true, def: 24 })),
    stepMinutes: safe(() => num(raw.stepMinutes, 'stepMinutes', { min: 5, max: 60, integer: true, def: 15 })),
    rpsPerInstance: safe(() => num(raw.rpsPerInstance, 'rpsPerInstance', { min: 1, max: 100000 })),
    minInstances: safe(() => num(raw.minInstances, 'minInstances', { min: 0, max: 500, integer: true, def: 1 })),
    maxInstances: safe(() => num(raw.maxInstances, 'maxInstances', { min: 1, max: 500, integer: true })),
    headroomPercent: safe(() => num(raw.headroomPercent, 'headroomPercent', { min: 0, max: 200, def: 30 })),
    scaleUpCooldownMin: safe(() => num(raw.scaleUpCooldownMin, 'scaleUpCooldownMin', { min: 0, max: 60, integer: true, def: 0 })),
    scaleDownCooldownMin: safe(() => num(raw.scaleDownCooldownMin, 'scaleDownCooldownMin', { min: 0, max: 240, integer: true, def: 15 })),
    instanceHourly: safe(() => num(raw.instanceHourly, 'instanceHourly', { min: 0.001, max: 100 })),
    slaTargetPercent: safe(() => num(raw.slaTargetPercent, 'slaTargetPercent', { min: 90, max: 99.99, def: 99.9 })),
    seed: safe(() => num(raw.seed, 'seed', { min: 0, max: 999999, integer: true, required: false, def: 42 })),
  };

  if (Object.keys(errors).length) {
    throw new ValidationError('Please fix the highlighted fields', errors);
  }
  if (input.peakRps < input.baseRps) {
    throw new ValidationError('Peak traffic must be at least the base traffic', {
      peakRps: 'Peak must be ≥ base traffic',
    });
  }
  if (input.maxInstances < input.minInstances) {
    throw new ValidationError('Max instances must be ≥ min instances', {
      maxInstances: 'Max must be ≥ min instances',
    });
  }
  if (input.durationHours * 60 / input.stepMinutes > 3000) {
    throw new ValidationError('Too many simulation steps', {
      stepMinutes: 'Use a larger step or shorter duration (max 3000 steps)',
    });
  }
  return input;
}

function rpsAt(pattern, input, minutes, frac, rand) {
  const h = (minutes / 60) % 24;
  const span = input.peakRps - input.baseRps;
  switch (pattern) {
    case 'steady':
      return input.baseRps;
    case 'diurnal':
      return input.baseRps + span * 0.5 * (1 + Math.cos((2 * Math.PI * ((h + 24 - 14) % 24)) / 24));
    case 'growth':
      return input.baseRps + span * frac;
    case 'spiky': {
      const baseline = input.baseRps + span * 0.15 * (0.5 + 0.5 * Math.sin(minutes / 30));
      const spike = rand() < input.stepMinutes / 180;
      return baseline + (spike ? span * (0.5 + 0.5 * rand()) : 0);
    }
    default:
      return input.baseRps;
  }
}

/** Integrate availability/cost for a FIXED instance count (used as baseline). */
function fixedBaseline(input, series) {
  const capacity = input.minInstances * input.rpsPerInstance;
  let totalRequests = 0;
  let unserved = 0;
  for (const p of series) {
    totalRequests += p.rps * p.intervalSeconds;
    unserved += Math.max(0, p.rps - capacity) * p.intervalSeconds;
  }
  const availabilityPct = totalRequests > 0 ? round((1 - unserved / totalRequests) * 100, 3) : 100;
  return {
    instances: input.minInstances,
    cost: round((input.minInstances * input.instanceHourly * input.durationHours), 2),
    availabilityPct,
    breachMinutes: series.filter((p) => p.rps > capacity).length * input.stepMinutes,
  };
}

function simulateScaling(raw) {
  const input = validateScalingInput(raw);

  const steps = Math.max(1, Math.round((input.durationHours * 60) / input.stepMinutes));
  const rand = mulberry32(input.seed);

  // 1) Traffic series
  const traffic = [];
  for (let s = 0; s <= steps; s++) {
    const minutes = s * input.stepMinutes;
    const rps = round(rpsAt(input.pattern, input, minutes, s / steps, rand), 2);
    traffic.push({ minutes, rps });
  }

  // 2) Scaling loop with cooldown policy
  let instances = clamp(Math.max(input.minInstances, 1), input.minInstances, input.maxInstances);
  let lastScaleMinutes = -Infinity;
  const series = [];
  const events = [];
  let totalRequests = 0;
  let unservedRequests = 0;
  let instanceMinutes = 0;
  let breachMinutes = 0;
  let peakInstances = instances;
  let instanceSum = 0;

  for (let s = 0; s < steps; s++) {
    const p = traffic[s];
    const next = traffic[s + 1];
    const desiredRaw = Math.ceil((p.rps * (1 + input.headroomPercent / 100)) / input.rpsPerInstance);
    const desired = clamp(desiredRaw, input.minInstances, input.maxInstances);

    let changed = false;
    if (desired > instances && p.minutes - lastScaleMinutes >= input.scaleUpCooldownMin) {
      events.push({
        minutes: p.minutes,
        time: fmtClock(p.minutes),
        from: instances,
        to: desired,
        direction: 'up',
        rps: p.rps,
        reason: `Traffic ${p.rps} rps needs ${desiredRaw} instances (with ${input.headroomPercent}% headroom)`,
      });
      instances = desired;
      lastScaleMinutes = p.minutes;
      changed = true;
    } else if (
      desired < instances &&
      p.minutes - lastScaleMinutes >= input.scaleDownCooldownMin
    ) {
      events.push({
        minutes: p.minutes,
        time: fmtClock(p.minutes),
        from: instances,
        to: desired,
        direction: 'down',
        rps: p.rps,
        reason: `Traffic ${p.rps} rps fits in ${desired} instances`,
      });
      instances = desired;
      lastScaleMinutes = p.minutes;
      changed = true;
    }

    const capacity = instances * input.rpsPerInstance;
    const unservedRps = Math.max(0, round(p.rps - capacity, 2));
    const intervalSeconds = input.stepMinutes * 60;

    totalRequests += p.rps * intervalSeconds;
    unservedRequests += unservedRps * intervalSeconds;
    instanceMinutes += instances * input.stepMinutes;
    if (unservedRps > 0) breachMinutes += input.stepMinutes;
    instanceSum += instances;
    peakInstances = Math.max(peakInstances, instances);

    series.push({
      minutes: p.minutes,
      time: fmtClock(p.minutes),
      rps: p.rps,
      instances,
      capacity,
      unservedRps,
      changed,
      nextRps: next ? next.rps : p.rps,
    });
  }

  const availabilityPct = totalRequests > 0 ? round((1 - unservedRequests / totalRequests) * 100, 3) : 100;
  const errorRatePct = round(100 - availabilityPct, 3);
  const autoScaledCost = round((instanceMinutes / 60) * input.instanceHourly, 2);
  const staticPeakCost = round(input.maxInstances * input.instanceHourly * input.durationHours, 2);
  const staticMin = fixedBaseline(input, series);
  const savingsVsPeak = staticPeakCost > 0 ? round(((staticPeakCost - autoScaledCost) / staticPeakCost) * 100, 1) : 0;

  const warnings = [];
  const maxCapacity = input.maxInstances * input.rpsPerInstance;
  if (input.peakRps > maxCapacity) {
    warnings.push(
      `Peak load (${input.peakRps} rps) exceeds max capacity (${input.maxInstances} × ${input.rpsPerInstance} = ${round(maxCapacity, 0)} rps) — SLA breaches are unavoidable. Raise max instances or use a bigger instance.`
    );
  }
  if (staticMin.availabilityPct < input.slaTargetPercent && availabilityPct >= input.slaTargetPercent) {
    warnings.push(
      `Running ${input.minInstances} fixed instance(s) would drop availability to ${staticMin.availabilityPct}% — auto scaling lifted it to ${availabilityPct}%.`
    );
  }
  if (input.scaleDownCooldownMin === 0 && (input.pattern === 'spiky' || input.pattern === 'diurnal')) {
    warnings.push('Zero scale-down cooldown on a variable pattern can cause instance flapping — 10–20 min is typical.');
  }
  if (events.length === 0 && input.maxInstances > input.minInstances) {
    warnings.push('No scaling events triggered — try a wider gap between base and peak traffic.');
  }

  return {
    input,
    series,
    events,
    kpis: {
      totalRequests: round(totalRequests),
      unservedRequests: round(unservedRequests),
      availabilityPct,
      errorRatePct,
      slaTargetPercent: input.slaTargetPercent,
      slaMet: availabilityPct >= input.slaTargetPercent,
      breachMinutes,
      avgInstances: round(instanceSum / steps, 2),
      peakInstances,
      scalingEvents: events.length,
      autoScaledCost,
      staticPeakCost,
      staticMinCost: staticMin.cost,
      staticMinAvailabilityPct: staticMin.availabilityPct,
      savingsVsStaticPeak: round(staticPeakCost - autoScaledCost, 2),
      savingsVsStaticPeakPercent: savingsVsPeak,
    },
    warnings,
    meta: {
      engine: 'rule-based v1',
      note: 'Simulation assumes each instance serves rpsPerInstance requests/second with linear cost.',
    },
  };
}

module.exports = { simulateScaling, validateScalingInput, PATTERNS, mulberry32 };
