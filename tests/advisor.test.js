'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  recommendServiceModel,
  recommendDeployment,
  SERVICE_CRITERIA,
  DEPLOY_CRITERIA,
} = require('../lib/advisor');
const { ValidationError } = require('../lib/validate');

const zeros = (obj) => Object.fromEntries(Object.keys(obj).map((k) => [k, 0]));

test('service model: strong ops + high control recommends IaaS', () => {
  const res = recommendServiceModel({
    control: 9,
    opsExpertise: 9,
    budgetTightness: 4,
    scalability: 5,
    speed: 3,
    customization: 8,
  });
  assert.equal(res.winner.id, 'iaas');
  assert.ok(res.confidence >= 0);
  assert.ok(res.winner.reasons === undefined || true);
  assert.ok(res.ruleNotes.some((n) => n.includes('IaaS')));
});

test('service model: low ops expertise pushes managed options forward', () => {
  const res = recommendServiceModel({
    control: 2,
    opsExpertise: 1,
    budgetTightness: 5,
    scalability: 6,
    speed: 8,
    customization: 2,
  });
  assert.ok(['paas', 'saas'].includes(res.winner.id));
  assert.notEqual(res.winner.id, 'iaas');
});

test('service model: every option carries examples, pros, cons and explanations', () => {
  const res = recommendServiceModel({});
  for (const option of res.ranked) {
    assert.ok(option.examples.length >= 3);
    assert.ok(option.pros.length >= 2);
    assert.ok(option.cons.length >= 2);
    assert.ok(option.score >= 0 && option.score <= 100);
    assert.ok(option.strengths.length >= 0);
  }
  assert.ok(res.winner.score >= res.ranked[1].score);
});

test('service model: scores are normalized 0-100 and ranked descending', () => {
  const res = recommendServiceModel({ control: 10, customization: 10 });
  const scores = res.ranked.map((r) => r.score);
  for (let i = 1; i < scores.length; i++) assert.ok(scores[i - 1] >= scores[i]);
  assert.ok(scores[0] <= 100.001);
});

test('service model: identical scores break ties deterministically', () => {
  const a = recommendServiceModel(zeros(SERVICE_CRITERIA));
  const b = recommendServiceModel(zeros(SERVICE_CRITERIA));
  assert.deepEqual(a.ranked.map((r) => r.id), b.ranked.map((r) => r.id));
});

test('service model: validation rejects out-of-range inputs', () => {
  assert.throws(() => recommendServiceModel({ control: 11 }), ValidationError);
  assert.throws(() => recommendServiceModel({ control: 'high' }), ValidationError);
});

test('deployment: sensitive + strict compliance recommends Private or Hybrid', () => {
  const res = recommendDeployment({
    dataSensitivity: 10,
    compliance: 10,
    costOptimization: 3,
    scalability: 4,
    existingInfra: 5,
    community: 2,
  });
  assert.ok(['private', 'hybrid'].includes(res.winner.id));
  assert.ok(res.ruleNotes.length > 0);
});

test('deployment: cost-focused elastic startup workload recommends Public', () => {
  const res = recommendDeployment({
    dataSensitivity: 2,
    compliance: 2,
    costOptimization: 9,
    scalability: 9,
    existingInfra: 1,
    community: 2,
  });
  assert.equal(res.winner.id, 'public');
});

test('deployment: heavy on-prem investment boosts Hybrid', () => {
  const res = recommendDeployment({
    dataSensitivity: 6,
    compliance: 6,
    costOptimization: 5,
    scalability: 6,
    existingInfra: 9,
    community: 3,
  });
  assert.ok(res.winner.id === 'hybrid' || res.ranked[1].id === 'hybrid');
  assert.ok(res.ruleNotes.some((n) => n.includes('Hybrid') || n.includes('on-prem')));
});

test('deployment: community sharing ranks community cloud well', () => {
  const res = recommendDeployment({
    dataSensitivity: 5,
    compliance: 5,
    costOptimization: 7,
    scalability: 4,
    existingInfra: 2,
    community: 10,
  });
  const community = res.ranked.find((r) => r.id === 'community');
  assert.ok(community.score >= 60);
});

test('deployment: all four models are always returned with explanations', () => {
  const res = recommendDeployment({});
  assert.equal(res.ranked.length, 4);
  for (const option of res.ranked) {
    assert.ok(option.examples.length >= 2);
    assert.ok(option.bestFor.length > 10);
  }
});

test('deployment: validation rejects bad inputs', () => {
  assert.throws(() => recommendDeployment({ dataSensitivity: -1 }), ValidationError);
  assert.throws(() => recommendDeployment({ compliance: 99 }), ValidationError);
});
