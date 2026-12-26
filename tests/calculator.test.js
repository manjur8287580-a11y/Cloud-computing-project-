'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calculateCosts, WORKLOAD_PRESETS } = require('../lib/calculator');
const { pricingConfig } = require('../lib/pricing');
const { ValidationError } = require('../lib/validate');

const validInput = {
  workloadType: 'web_app',
  serverCount: 3,
  vcpu: 2,
  ramGB: 4,
  storageGB: 100,
  bandwidthGB: 500,
  utilization: 60,
  hoursPerMonth: 730,
  pricingModel: 'on_demand',
  regionId: 'us-east',
};

test('returns a result for every provider with monthly/hourly/yearly costs', () => {
  const res = calculateCosts(validInput);
  const fitting = res.results.filter((r) => r.fits);
  assert.equal(fitting.length, Object.keys(pricingConfig.providers).length);
  for (const r of fitting) {
    assert.ok(r.monthly > 0);
    assert.ok(r.yearly === Math.round(r.yearly * 100) / 100);
    assert.ok(r.hourly > 0);
    assert.ok(r.breakdown.computeMonthly > 0);
  }
});

test('picks the smallest/cheapest fitting instance per provider', () => {
  const res = calculateCosts({ ...validInput, vcpu: 2, ramGB: 2 });
  const aws = res.results.find((r) => r.provider === 'aws');
  // cheapest AWS instance with 2 vCPU / 2 GB is t3.small ($0.0208)
  assert.equal(aws.instance.id, 't3.small');
});

test('compute cost math is exact and transparent', () => {
  const res = calculateCosts(validInput);
  const gcp = res.results.find((r) => r.provider === 'gcp');
  // gcp e2-medium hourly 0.0335, discount 0, region 1.0
  const expectedCompute = Math.round(0.0335 * 3 * 730 * 100) / 100;
  const expectedStorage = Math.round(100 * 0.04 * 100) / 100;
  const expectedEgress = Math.round(Math.max(0, 500 - 200) * 0.12 * 100) / 100;
  assert.equal(gcp.breakdown.computeMonthly, expectedCompute);
  assert.equal(gcp.breakdown.storageMonthly, expectedStorage);
  assert.equal(gcp.breakdown.bandwidthMonthly, expectedEgress);
  assert.equal(gcp.monthly, Math.round((expectedCompute + expectedStorage + expectedEgress) * 100) / 100);
});

test('cheapest option and savings percentage are correct', () => {
  const res = calculateCosts(validInput);
  const monthlies = res.results.filter((r) => r.fits).map((r) => r.monthly);
  assert.equal(res.cheapest.monthly, Math.min(...monthlies));
  assert.equal(res.mostExpensive.monthly, Math.max(...monthlies));
  const expectedPct =
    Math.round(((res.mostExpensive.monthly - res.cheapest.monthly) / res.mostExpensive.monthly) * 1000) / 10;
  assert.equal(res.savings.percent, expectedPct);
  assert.equal(res.savings.monthly, Math.round((res.mostExpensive.monthly - res.cheapest.monthly) * 100) / 100);
});

test('reserved and spot billing models reduce cost by configured discount', () => {
  const onDemand = calculateCosts({ ...validInput, pricingModel: 'on_demand' });
  const reserved = calculateCosts({ ...validInput, pricingModel: 'reserved_1yr' });
  const spot = calculateCosts({ ...validInput, pricingModel: 'spot' });
  assert.ok(reserved.cheapest.monthly < onDemand.cheapest.monthly);
  assert.ok(spot.cheapest.monthly < reserved.cheapest.monthly);

  const aws = reserved.results.find((r) => r.provider === 'aws');
  const eff = Math.round(0.0416 * (1 - 0.31) * 1e5) / 1e5; // engine rounds effective hourly to 5 dp
  assert.equal(aws.breakdown.computeMonthly, Math.round(eff * 3 * 730 * 100) / 100);
});

test('region multiplier changes price', () => {
  const east = calculateCosts({ ...validInput, regionId: 'us-east' });
  const singapore = calculateCosts({ ...validInput, regionId: 'ap-southeast' });
  assert.ok(singapore.cheapest.monthly > east.cheapest.monthly);
});

test('free egress allowance is deducted from bandwidth billing', () => {
  const res = calculateCosts({ ...validInput, bandwidthGB: 50 }); // below every free tier
  for (const r of res.results.filter((x) => x.fits)) {
    assert.equal(r.breakdown.bandwidthMonthly, 0);
  }
});

test('invalid inputs raise ValidationError with field messages', () => {
  assert.throws(() => calculateCosts({ ...validInput, serverCount: 0 }), ValidationError);
  assert.throws(() => calculateCosts({ ...validInput, vcpu: 'abc' }), ValidationError);
  assert.throws(() => calculateCosts({ ...validInput, ramGB: -2 }), ValidationError);
  assert.throws(() => calculateCosts({ ...validInput, pricingModel: 'crypto' }), ValidationError);
  try {
    calculateCosts({ ...validInput, vcpu: 999 });
  } catch (e) {
    assert.equal(e.name, 'ValidationError');
    assert.ok(e.fields.vcpu);
  }
});

test('oversized requirements produce a friendly no-fit error, not a crash', () => {
  try {
    calculateCosts({ ...validInput, vcpu: 128, ramGB: 1024, serverCount: 1 });
    assert.fail('should throw');
  } catch (e) {
    assert.equal(e.name, 'ValidationError');
  }
});

test('right-size tip appears when utilization is low and saves money', () => {
  const res = calculateCosts({ ...validInput, vcpu: 8, ramGB: 8, utilization: 20 });
  assert.ok(res.rightSize);
  assert.ok(res.rightSize.savingMonthly > 0);
  assert.equal(res.rightSize.targetVcpu, Math.ceil((8 * 20) / 50));
});

test('no right-size tip when utilization is high', () => {
  const res = calculateCosts({ ...validInput, utilization: 80 });
  assert.equal(res.rightSize, null);
});

test('every workload preset exposes complete defaults', () => {
  for (const preset of Object.values(WORKLOAD_PRESETS)) {
    for (const key of ['serverCount', 'vcpu', 'ramGB', 'storageGB', 'bandwidthGB', 'utilization']) {
      assert.ok(preset.defaults[key] !== undefined, `preset ${preset.label} missing ${key}`);
    }
  }
});

test('yearly equals monthly x 12 for the cheapest option', () => {
  const res = calculateCosts(validInput);
  assert.equal(res.cheapest.yearly, Math.round(res.cheapest.monthly * 12 * 100) / 100);
});
