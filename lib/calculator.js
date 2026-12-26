'use strict';

/**
 * CloudWise Cost Calculator engine — transparent, rule-based.
 *
 * Rules (documented in README and shown in the UI):
 *  1. A provider "fits" when it has an instance type with
 *     vCPU >= required vCPU AND RAM >= required RAM (per server).
 *  2. The cheapest fitting instance type is selected per provider.
 *  3. monthly = compute + storage + bandwidth
 *     - compute  = instanceHourly x (1 - billingDiscount) x regionMultiplier
 *                  x serverCount x hoursPerMonth
 *     - storage  = storageGB x storagePricePerGBMonth
 *     - bandwidth= max(0, bandwidthGB - freeEgressGB) x pricePerGB
 *  4. hourly (blended) = monthly / hoursPerMonth; yearly = monthly x 12.
 *  5. Savings compare the cheapest vs the most expensive fitting provider.
 *  6. Right-sizing tip: if average utilization <= 50%, suggest a spec sized
 *     to keep ~50% headroom: target vCPU = ceil(vcpu x utilization / 50).
 */

const { ValidationError, num, oneOf, round, clamp } = require('./validate');
const { pricingConfig, findCheapestInstance } = require('./pricing');

const WORKLOAD_PRESETS = {
  web_app: {
    label: 'Web Application',
    description: 'Typical web app / CMS behind a load balancer',
    defaults: { serverCount: 3, vcpu: 2, ramGB: 4, storageGB: 80, bandwidthGB: 500, utilization: 60 },
  },
  api_backend: {
    label: 'API Backend',
    description: 'Stateless REST/GraphQL API tier',
    defaults: { serverCount: 2, vcpu: 4, ramGB: 8, storageGB: 100, bandwidthGB: 1000, utilization: 65 },
  },
  database: {
    label: 'Database Server',
    description: 'Relational DB with steady memory pressure',
    defaults: { serverCount: 1, vcpu: 4, ramGB: 16, storageGB: 500, bandwidthGB: 200, utilization: 70 },
  },
  ml_batch: {
    label: 'ML / Batch Processing',
    description: 'Compute-heavy training or ETL jobs',
    defaults: { serverCount: 1, vcpu: 8, ramGB: 32, storageGB: 250, bandwidthGB: 300, utilization: 85 },
  },
  microservices: {
    label: 'Microservices Cluster',
    description: 'Many small services across a fleet',
    defaults: { serverCount: 6, vcpu: 2, ramGB: 8, storageGB: 60, bandwidthGB: 800, utilization: 55 },
  },
};

/** Validate + normalize calculator input. Throws ValidationError. */
function validateCalculatorInput(raw) {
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
    workloadType: safe(() => oneOf(raw.workloadType, 'workloadType', Object.keys(WORKLOAD_PRESETS), 'web_app')),
    serverCount: safe(() => num(raw.serverCount, 'serverCount', { min: 1, max: 500, integer: true })),
    vcpu: safe(() => num(raw.vcpu, 'vcpu', { min: 1, max: 128, integer: true })),
    ramGB: safe(() => num(raw.ramGB, 'ramGB', { min: 0.5, max: 1024 })),
    storageGB: safe(() => num(raw.storageGB, 'storageGB', { min: 0, max: 100000, def: 0 })),
    bandwidthGB: safe(() => num(raw.bandwidthGB, 'bandwidthGB', { min: 0, max: 1000000, def: 0 })),
    utilization: safe(() => num(raw.utilization, 'utilization', { min: 1, max: 100, def: 60 })),
    hoursPerMonth: safe(() => num(raw.hoursPerMonth, 'hoursPerMonth', { min: 1, max: 744, def: pricingConfig.hoursPerMonth })),
    pricingModel: safe(() => oneOf(raw.pricingModel, 'pricingModel', Object.keys(pricingConfig.billingModels), 'on_demand')),
    regionId: safe(() => oneOf(raw.regionId, 'regionId', pricingConfig.regions.map((r) => r.id), pricingConfig.regions[0].id)),
  };

  if (Object.keys(errors).length) {
    throw new ValidationError('Please fix the highlighted fields', errors);
  }
  return input;
}

/** Run the full multi-cloud comparison. Returns a result object or throws. */
function calculateCosts(raw) {
  const input = validateCalculatorInput(raw);
  const region = pricingConfig.regions.find((r) => r.id === input.regionId);
  const model = pricingConfig.billingModels[input.pricingModel];

  const results = [];
  for (const provider of Object.values(pricingConfig.providers)) {
    const instance = findCheapestInstance(provider, input.vcpu, input.ramGB);

    if (!instance) {
      results.push({
        provider: provider.id,
        providerName: provider.name,
        color: provider.color,
        fits: false,
        reason: `No standard instance offers ${input.vcpu} vCPU / ${input.ramGB} GB in one VM — use a larger family or split the workload across nodes.`,
      });
      continue;
    }

    const effectiveHourly = round(instance.hourly * (1 - model.discount) * region.multiplier, 5);
    const computeMonthly = round(effectiveHourly * input.serverCount * input.hoursPerMonth);
    const storageMonthly = round(input.storageGB * provider.storagePerGBMonth);
    const billableEgressGB = Math.max(0, input.bandwidthGB - provider.freeEgressGB);
    const bandwidthMonthly = round(billableEgressGB * provider.bandwidthPerGB);
    const monthly = round(computeMonthly + storageMonthly + bandwidthMonthly);

    results.push({
      provider: provider.id,
      providerName: provider.name,
      color: provider.color,
      fits: true,
      instance: {
        id: instance.id,
        name: instance.name,
        family: instance.family,
        vcpu: instance.vcpu,
        ramGB: instance.ramGB,
        listHourly: instance.hourly,
        effectiveHourly,
      },
      breakdown: { computeMonthly, storageMonthly, bandwidthMonthly, billableEgressGB },
      hourly: round(monthly / input.hoursPerMonth, 4),
      monthly,
      yearly: round(monthly * 12),
    });
  }

  const fitting = results.filter((r) => r.fits);
  if (!fitting.length) {
    throw new ValidationError(
      'No provider offers a single instance that fits this specification',
      { vcpu: 'Try reducing vCPU/RAM per server, or split the workload across more servers' }
    );
  }

  const sorted = [...fitting].sort((a, b) => a.monthly - b.monthly);
  const cheapest = sorted[0];
  const mostExpensive = sorted[sorted.length - 1];
  const savingsMonthly = round(mostExpensive.monthly - cheapest.monthly);
  const savingsPercent = mostExpensive.monthly > 0 ? round((savingsMonthly / mostExpensive.monthly) * 100, 1) : 0;

  // Billing-model comparison for the cheapest provider (transparent discounts).
  const billingComparison = Object.entries(pricingConfig.billingModels).map(([id, m]) => {
    const effHourly = round(cheapest.instance.listHourly * (1 - m.discount) * region.multiplier, 5);
    const computeMonthly = round(effHourly * input.serverCount * input.hoursPerMonth);
    const total = round(
      computeMonthly + cheapest.breakdown.storageMonthly + cheapest.breakdown.bandwidthMonthly
    );
    return {
      id,
      label: m.label,
      note: m.note,
      discountPercent: round(m.discount * 100, 1),
      effectiveHourly: effHourly,
      computeMonthly,
      totalMonthly: total,
      yearly: round(total * 12),
      vsOnDemandPercent: null, // filled below
    };
  });
  const onDemandTotal = billingComparison.find((b) => b.id === 'on_demand').totalMonthly;
  billingComparison.forEach((b) => {
    b.vsOnDemandPercent = onDemandTotal > 0 ? round(((onDemandTotal - b.totalMonthly) / onDemandTotal) * 100, 1) : 0;
  });

  // Right-sizing tip (rule-based, explainable).
  let rightSize = null;
  if (input.utilization <= 50) {
    const targetVcpu = Math.max(1, Math.ceil((input.vcpu * input.utilization) / 50));
    const targetRam = Math.max(1, Math.ceil((input.ramGB * input.utilization) / 50));
    let best = null;
    for (const provider of Object.values(pricingConfig.providers)) {
      const inst = findCheapestInstance(provider, targetVcpu, targetRam);
      if (!inst) continue;
      const effHourly = round(inst.hourly * (1 - model.discount) * region.multiplier, 5);
      const computeMonthly = round(effHourly * input.serverCount * input.hoursPerMonth);
      const monthlyTotal = round(
        computeMonthly + cheapest.breakdown.storageMonthly + cheapest.breakdown.bandwidthMonthly
      );
      if (!best || monthlyTotal < best.monthly) {
        best = {
          provider: provider.id,
          providerName: provider.name,
          color: provider.color,
          instanceId: inst.name,
          vcpu: inst.vcpu,
          ramGB: inst.ramGB,
          monthly: monthlyTotal,
        };
      }
    }
    if (best && best.monthly < cheapest.monthly) {
      rightSize = {
        ...best,
        targetVcpu,
        targetRam,
        savingMonthly: round(cheapest.monthly - best.monthly),
        savingPercent: round(((cheapest.monthly - best.monthly) / cheapest.monthly) * 100, 1),
        rationale: `You selected ${input.utilization}% average utilization. A ${targetVcpu} vCPU / ${targetRam} GB server still leaves ~50% headroom at peak.`,
      };
    }
  }

  const warnings = [];
  if (input.utilization >= 95) {
    warnings.push('Utilization ≥ 95% leaves no burst headroom — production workloads typically target 60–75%.');
  }
  if (input.bandwidthGB > 5000) {
    warnings.push('Egress above 5 TB/month dominates cost on most clouds — consider a CDN.');
  }

  return {
    input,
    currency: pricingConfig.currency,
    region: { id: region.id, label: region.label, multiplier: region.multiplier },
    pricingModel: { id: input.pricingModel, label: model.label, note: model.note },
    results: results.sort((a, b) => (a.fits === b.fits ? a.monthly - b.monthly : a.fits ? -1 : 1)),
    cheapest,
    mostExpensive,
    savings: { monthly: savingsMonthly, yearly: round(savingsMonthly * 12), percent: savingsPercent },
    billingComparison,
    rightSize,
    warnings,
    meta: {
      engine: 'rule-based v1',
      hoursPerMonth: input.hoursPerMonth,
      note: 'All costs are estimates computed from configurable sample pricing (lib/pricing.js).',
    },
  };
}

/** Clamp helper re-exported for UI convenience. */
const clampNumber = clamp;

module.exports = { calculateCosts, validateCalculatorInput, WORKLOAD_PRESETS, clampNumber };
