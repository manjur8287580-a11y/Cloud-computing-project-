'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { simulateScaling, mulberry32 } = require('../lib/scaling');
const { ValidationError } = require('../lib/validate');

const base = {
  pattern: 'diurnal',
  baseRps: 100,
  peakRps: 1000,
  durationHours: 24,
  stepMinutes: 60,
  rpsPerInstance: 100,
  minInstances: 1,
  maxInstances: 20,
  headroomPercent: 0,
  scaleUpCooldownMin: 0,
  scaleDownCooldownMin: 0,
  instanceHourly: 0.0416,
  slaTargetPercent: 99.9,
  seed: 42,
};

test('produces a complete series with one point per step', () => {
  const res = simulateScaling({ ...base, stepMinutes: 15 });
  assert.equal(res.series.length, 96);
  for (const p of res.series) {
    assert.ok(p.rps >= 0);
    assert.ok(p.instances >= 1 && p.instances <= 20);
    assert.equal(p.capacity, p.instances * 100);
  }
});

test('instance count is clamped to [min, max]', () => {
  const res = simulateScaling(base);
  for (const p of res.series) {
    assert.ok(p.instances <= 20);
    assert.ok(p.instances >= 1);
  }
});

test('steady pattern never scales when base fits min capacity', () => {
  const res = simulateScaling({ ...base, pattern: 'steady', baseRps: 50, headroomPercent: 30 });
  assert.equal(res.events.length, 0);
  assert.equal(res.kpis.scalingEvents, 0);
});

test('diurnal pattern peaks near 14:00 and scales up then down', () => {
  const res = simulateScaling(base);
  const peakPoint = res.series.reduce((a, b) => (b.rps > a.rps ? b : a));
  assert.ok(peakPoint.time.startsWith('13') || peakPoint.time.startsWith('14'));
  assert.ok(res.events.some((e) => e.direction === 'up'));
  assert.ok(res.events.some((e) => e.direction === 'down'));
});

test('scale-down cooldown delays reducing instances', () => {
  const withCooldown = simulateScaling({
    ...base,
    stepMinutes: 30,
    scaleDownCooldownMin: 120,
  });
  const downs = withCooldown.events.filter((e) => e.direction === 'down');
  // consecutive scale-downs must be ≥ cooldown apart
  for (let i = 1; i < downs.length; i++) {
    assert.ok(downs[i].minutes - downs[i - 1].minutes >= 120);
  }
});

test('unserved traffic appears when peak exceeds max capacity, with SLA breaches', () => {
  const res = simulateScaling({ ...base, maxInstances: 5, rpsPerInstance: 100 });
  assert.ok(res.kpis.unservedRequests > 0);
  assert.ok(res.kpis.availabilityPct < 100);
  assert.ok(res.kpis.breachMinutes > 0);
  assert.equal(res.kpis.slaMet, false);
  assert.ok(res.warnings.some((w) => w.includes('exceeds max capacity')));
});

test('availability math matches served/total requests', () => {
  const res = simulateScaling({ ...base, maxInstances: 5, rpsPerInstance: 100 });
  const expected = Math.round((1 - res.kpis.unservedRequests / res.kpis.totalRequests) * 100000) / 1000;
  assert.equal(res.kpis.availabilityPct, expected);
});

test('cost integrates instances x hourly x hours', () => {
  const res = simulateScaling({ ...base, pattern: 'steady', baseRps: 100, headroomPercent: 0, minInstances: 1, maxInstances: 1 });
  // every step uses exactly 1 instance for 24h at 0.0416/hr
  assert.equal(res.kpis.autoScaledCost, Math.round(0.0416 * 24 * 100) / 100);
});

test('autoscaling is cheaper than always-on peak capacity', () => {
  const res = simulateScaling(base);
  assert.ok(res.kpis.autoScaledCost < res.kpis.staticPeakCost);
  assert.ok(res.kpis.savingsVsStaticPeakPercent > 0);
});

test('spiky pattern is deterministic for the same seed', () => {
  const a = simulateScaling({ ...base, pattern: 'spiky', seed: 7 });
  const b = simulateScaling({ ...base, pattern: 'spiky', seed: 7 });
  assert.deepEqual(a.series, b.series);
  const c = simulateScaling({ ...base, pattern: 'spiky', seed: 8 });
  assert.notDeepEqual(a.series, c.series);
});

test('min-only baseline availability is reported for comparison', () => {
  const res = simulateScaling(base);
  assert.ok(res.kpis.staticMinAvailabilityPct <= 100);
  assert.ok(res.kpis.autoScaledCost >= res.kpis.staticMinCost);
});

test('validation rejects impossible configurations with clear fields', () => {
  assert.throws(() => simulateScaling({ ...base, peakRps: 50 }), ValidationError);
  assert.throws(() => simulateScaling({ ...base, maxInstances: 0 }), ValidationError);
  assert.throws(() => simulateScaling({ ...base, minInstances: 30, maxInstances: 10 }), ValidationError);
  assert.throws(() => simulateScaling({ ...base, rpsPerInstance: 0 }), ValidationError);
  assert.throws(() => simulateScaling({ ...base, stepMinutes: 3 }), ValidationError); // below minimum step
});

test('seeded PRNG is deterministic', () => {
  const a = mulberry32(1);
  const b = mulberry32(1);
  assert.equal(a(), b());
  assert.equal(a(), b());
});
