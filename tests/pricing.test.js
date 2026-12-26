'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { pricingConfig, findCheapestInstance, findFittingInstances } = require('../lib/pricing');
const { clamp, round } = require('../lib/validate');
const { currency, pct, compactNumber } = require('../lib/format');

test('pricing catalog integrity: every provider has valid instances', () => {
  for (const provider of Object.values(pricingConfig.providers)) {
    assert.ok(provider.instances.length >= 5, `${provider.name} needs instances`);
    const ids = new Set();
    for (const inst of provider.instances) {
      assert.ok(inst.id && inst.name);
      assert.ok(!ids.has(inst.id), `duplicate instance id ${inst.id} in ${provider.name}`);
      ids.add(inst.id);
      assert.ok(inst.vcpu >= 1 && inst.ramGB >= 0.5);
      assert.ok(inst.hourly > 0 && inst.hourly < 10, `${inst.id} hourly looks wrong`);
      assert.ok(['general', 'compute', 'memory'].includes(inst.family));
    }
    // instances sorted ascending by price helps determinism
    const hourlies = provider.instances.map((i) => i.hourly);
    assert.ok(Math.min(...hourlies) > 0);
    assert.ok(Math.max(...hourlies) >= Math.min(...hourlies));
  }
});

test('pricing catalog: storage and bandwidth rates are positive', () => {
  for (const provider of Object.values(pricingConfig.providers)) {
    assert.ok(provider.storagePerGBMonth > 0);
    assert.ok(provider.bandwidthPerGB > 0);
    assert.ok(provider.freeEgressGB >= 0);
    assert.match(provider.color, /^#[0-9A-Fa-f]{6}$/);
  }
});

test('billing models have increasing discounts', () => {
  const d = pricingConfig.billingModels;
  assert.ok(d.reserved_1yr.discount > d.on_demand.discount);
  assert.ok(d.reserved_3yr.discount > d.reserved_1yr.discount);
  assert.ok(d.spot.discount > d.reserved_1yr.discount);
  assert.ok(d.spot.discount < 1);
});

test('findCheapestInstance returns null when nothing fits', () => {
  const aws = pricingConfig.providers.aws;
  assert.equal(findCheapestInstance(aws, 64, 16), null);
  const got = findCheapestInstance(aws, 2, 2);
  assert.equal(got.id, 't3.small');
});

test('findFittingInstances respects both vcpu and ram constraints', () => {
  const aws = pricingConfig.providers.aws;
  const fits = findFittingInstances(aws, 4, 8);
  for (const inst of fits) {
    assert.ok(inst.vcpu >= 4 && inst.ramGB >= 8);
  }
  assert.ok(fits[0].hourly <= fits[fits.length - 1].hourly);
});

test('format helpers produce sane output', () => {
  assert.equal(currency(1234.5), '$1,234.50');
  assert.equal(currency(0), '$0.00');
  assert.equal(currency(2500, { compact: true }), '$2.5K');
  assert.equal(pct(12.34), '12.3%');
  assert.ok(compactNumber(15000).length > 0);
});

test('clamp and round helpers', () => {
  assert.equal(clamp(5, 1, 3), 3);
  assert.equal(clamp(-2, 1, 3), 1);
  assert.equal(round(1.005, 2), 1.01);
});
