'use strict';

/**
 * CloudWise Advisors — transparent weighted-scoring engines.
 *
 * Both advisors work the same way:
 *  1. The user rates their needs 0–10 on several criteria.
 *  2. Each option has a fixed "fit" value per criterion (0–10) encoding how
 *     well that option serves a HIGH need on that criterion. Fit values are
 *     published in the UI and README — nothing is hidden.
 *  3. score(option) = Σ(need_c × fit[option][c]) / Σ(need_c × 10) × 100
 *  4. Deterministic business rules add explanation notes (not score hacks).
 */

const { ValidationError, num, oneOf, round, clamp } = require('./validate');

// ---------------------------------------------------------------- helpers

function normalizeInputs(raw, criteria, name) {
  const out = {};
  const errors = {};
  for (const key of Object.keys(criteria)) {
    try {
      out[key] = num(raw ? raw[key] : undefined, key, { min: 0, max: 10, required: false, def: 5 });
    } catch (e) {
      if (e instanceof ValidationError) errors[key] = e.fields[key];
      else throw e;
    }
  }
  if (Object.keys(errors).length) {
    throw new ValidationError(`Invalid ${name} inputs`, errors);
  }
  return out;
}

function scoreOptions(criteria, inputs, options) {
  const optionIds = Object.keys(options);
  let totalWeight = 0;
  const contributions = {}; // optionId -> { criterion: points }

  for (const id of optionIds) contributions[id] = {};
  for (const key of Object.keys(criteria)) {
    const need = inputs[key];
    totalWeight += need * 10;
    for (const id of optionIds) {
      contributions[id][key] = need * options[id].fit[key];
    }
  }
  if (totalWeight === 0) totalWeight = 1; // all-zero needs → equal weights

  return optionIds
    .map((id) => {
      const raw = Object.values(contributions[id]).reduce((a, b) => a + b, 0);
      const score = round((raw / totalWeight) * 100, 1);
      // strongest & weakest criteria for explanation
      const rankedCriteria = Object.keys(criteria)
        .map((key) => ({ key, label: criteria[key].label, need: inputs[key], fit: options[id].fit[key], points: contributions[id][key] }))
        .sort((a, b) => b.points - a.points);
      return {
        id,
        label: options[id].label,
        tagline: options[id].tagline,
        score,
        strengths: rankedCriteria.filter((c) => c.fit >= 7).slice(0, 3),
        weaknesses: rankedCriteria.filter((c) => c.fit <= 3).slice(0, 3),
        topCriteria: rankedCriteria.slice(0, 2),
      };
    })
    .sort((a, b) => b.score - a.score);
}

function attachExtras(ranked, options) {
  return ranked.map((r) => ({
    ...r,
    examples: options[r.id].examples,
    pros: options[r.id].pros,
    cons: options[r.id].cons,
    bestFor: options[r.id].bestFor,
  }));
}

// ------------------------------------------------- Service model advisor

const SERVICE_CRITERIA = {
  control: { label: 'Control over infrastructure', hint: 'OS-level access, custom networking, kernels' },
  opsExpertise: { label: 'Ops expertise available', hint: 'Can your team patch, scale and babysit servers?' },
  budgetTightness: { label: 'Budget tightness', hint: '10 = needs the lowest possible TCO' },
  scalability: { label: 'Scalability demand', hint: 'How sharply and unpredictably load grows' },
  speed: { label: 'Time-to-market pressure', hint: 'Ship this week vs ship this quarter' },
  customization: { label: 'Custom runtime needs', hint: 'Special binaries, drivers, legacy stacks' },
};

const SERVICE_OPTIONS = {
  iaas: {
    label: 'IaaS — Infrastructure as a Service',
    tagline: 'Raw VMs, networks and storage you assemble and operate',
    fit: { control: 10, opsExpertise: 10, budgetTightness: 7, scalability: 8, speed: 3, customization: 10 },
    examples: ['AWS EC2', 'Azure Virtual Machines', 'Google Compute Engine', 'DigitalOcean Droplets'],
    pros: ['Maximum control and flexibility', 'Pay for exact capacity you provision', 'Lift-and-shift legacy apps easily'],
    cons: ['You patch, secure and scale everything', 'Highest ops burden and staffing need', 'Slowest to launch new services'],
    bestFor: 'Teams with strong DevOps skills that need full control or custom runtimes.',
  },
  paas: {
    label: 'PaaS — Platform as a Service',
    tagline: 'Deploy code; the cloud runs the runtime, scaling and patching',
    fit: { control: 6, opsExpertise: 4, budgetTightness: 5, scalability: 9, speed: 8, customization: 6 },
    examples: ['Heroku', 'Google App Engine', 'Azure App Service', 'AWS Elastic Beanstalk', 'Vercel'],
    pros: ['Fastest developer iteration', 'Built-in autoscaling and patching', 'No server management at all'],
    cons: ['Less control over OS and network', 'Platform lock-in risk', 'Can cost more at very large scale'],
    bestFor: 'Product teams that want to ship features, not infrastructure.',
  },
  saas: {
    label: 'SaaS — Software as a Service',
    tagline: 'Finished software you subscribe to and configure',
    fit: { control: 2, opsExpertise: 1, budgetTightness: 3, scalability: 7, speed: 10, customization: 2 },
    examples: ['Google Workspace', 'Microsoft 365', 'Salesforce', 'Slack', 'Zoom'],
    pros: ['Zero infrastructure or maintenance', 'Predictable per-seat pricing', 'Instant onboarding'],
    cons: ['Minimal customization', 'Data lives in vendor’s environment', 'Costs grow with every seat'],
    bestFor: 'Business functions (email, CRM, collaboration) where buying beats building.',
  },
};

const SERVICE_RULES = [
  {
    when: (i) => i.control >= 8 && i.opsExpertise >= 7,
    note: 'High control needs + a strong ops team → IaaS is a natural fit.',
  },
  {
    when: (i) => i.opsExpertise <= 3 && i.customization <= 4,
    note: 'Low ops capacity with standard requirements → managed platforms (PaaS/SaaS) reduce risk.',
  },
  {
    when: (i) => i.speed >= 8 && i.control <= 4,
    note: 'Urgent delivery without special control needs → PaaS/SaaS wins on time-to-market.',
  },
  {
    when: (i) => i.budgetTightness >= 8 && i.scalability >= 7,
    note: 'Tight budget + spiky scale → pay-per-use IaaS with autoscaling avoids idle spend.',
  },
  {
    when: (i) => i.customization >= 8,
    note: 'Heavy customization rules out most SaaS products.',
  },
];

function recommendServiceModel(rawInputs) {
  const inputs = normalizeInputs(rawInputs, SERVICE_CRITERIA, 'service-model');
  let ranked = scoreOptions(SERVICE_CRITERIA, inputs, SERVICE_OPTIONS);
  const ruleNotes = SERVICE_RULES.filter((r) => r.when(inputs)).map((r) => r.note);

  // Deterministic rule bonus (documented): matching rules add +3 points.
  ranked = ranked.map((r) => ({ ...r, ruleBonus: 0 }));
  if (ruleNotes.length > 0) {
    const w = ranked[0];
    w.score = round(Math.min(100, w.score + 3), 1);
    w.ruleBonus = 3;
  }
  ranked = attachExtras(ranked, SERVICE_OPTIONS);

  const winner = ranked[0];
  const runnerUp = ranked[1];
  return {
    type: 'service-model',
    criteria: SERVICE_CRITERIA,
    inputs,
    ranked,
    winner,
    runnerUp,
    confidence: round(winner.score - runnerUp.score, 1),
    ruleNotes,
    meta: { engine: 'weighted scoring v1', note: 'Scores = Σ(your need × option fit) ÷ max possible, normalized to 100.' },
  };
}

// ------------------------------------------------ Deployment model advisor

const DEPLOY_CRITERIA = {
  dataSensitivity: { label: 'Data sensitivity', hint: 'Impact if customer/health/financial data leaks' },
  compliance: { label: 'Compliance strictness', hint: 'GDPR, HIPAA, PCI-DSS, data-residency rules' },
  costOptimization: { label: 'Cost optimization focus', hint: '10 = minimize spend is the top priority' },
  scalability: { label: 'Scalability variability', hint: 'Unpredictable, spiky demand' },
  existingInfra: { label: 'Existing on-prem investment', hint: 'Racks, licenses and skills you already own' },
  community: { label: 'Community / sector sharing', hint: 'Peers in your industry could share one cloud' },
};

const DEPLOY_OPTIONS = {
  public: {
    label: 'Public Cloud',
    tagline: 'Multi-tenant provider infrastructure (AWS, Azure, GCP)',
    fit: { dataSensitivity: 2, compliance: 3, costOptimization: 9, scalability: 10, existingInfra: 2, community: 4 },
    examples: ['AWS', 'Microsoft Azure', 'Google Cloud', 'DigitalOcean'],
    pros: ['Elastic scale, pay-per-use', 'No hardware to buy', 'Global regions in minutes'],
    cons: ['Shared tenancy concerns for strict compliance', 'Egress fees add up', 'Less data-location control'],
    bestFor: 'Startups, web apps, and variable workloads needing elasticity at low entry cost.',
  },
  private: {
    label: 'Private Cloud',
    tagline: 'Dedicated infrastructure for one organization',
    fit: { dataSensitivity: 10, compliance: 9, costOptimization: 3, scalability: 5, existingInfra: 9, community: 2 },
    examples: ['On-premises data centre', 'VMware vSphere', 'OpenStack', 'HPE GreenLake'],
    pros: ['Maximum control, isolation and data residency', 'Easier for strict regulated audits', 'Predictable performance'],
    cons: ['Highest upfront capex', 'You own capacity planning', 'Slower to scale'],
    bestFor: 'Banks, hospitals and governments with strict data control mandates.',
  },
  hybrid: {
    label: 'Hybrid Cloud',
    tagline: 'Private core + public cloud burst for the best of both',
    fit: { dataSensitivity: 7, compliance: 8, costOptimization: 7, scalability: 8, existingInfra: 8, community: 5 },
    examples: ['AWS Outposts', 'Azure Arc / Azure Stack', 'Google Anthos', 'On-prem + CDN burst'],
    pros: ['Keep sensitive data private, burst spikes public', 'Reuse existing hardware investment', 'Gradual cloud migration path'],
    cons: ['Most complex to operate', 'Needs integration & networking skills', 'Split tooling/visibility'],
    bestFor: 'Enterprises with sensitive core systems and elastic public-facing tiers.',
  },
  community: {
    label: 'Community Cloud',
    tagline: 'Shared cloud for organizations with common needs',
    fit: { dataSensitivity: 6, compliance: 6, costOptimization: 8, scalability: 5, existingInfra: 3, community: 10 },
    examples: ['Government community clouds (GovCloud)', 'Research/Edu consortium clouds', 'Banking-sector clouds'],
    pros: ['Costs split across members', 'Compliance baseline tuned to your sector', 'Shared standards & tooling'],
    cons: ['Limited to participating organizations', 'Governance needs coordination', 'Smaller feature ecosystem'],
    bestFor: 'Hospitals, universities, or agencies with shared compliance profiles.',
  },
};

const DEPLOY_RULES = [
  {
    when: (i) => i.compliance >= 8 && i.dataSensitivity >= 8,
    note: 'Strict compliance + sensitive data → keep the core private (Private/Hybrid).',
  },
  {
    when: (i) => i.existingInfra >= 7,
    note: 'Significant on-prem investment → Hybrid lets you reuse it while bursting to public cloud.',
  },
  {
    when: (i) => i.community >= 8,
    note: 'Strong sector-sharing potential → Community cloud splits cost and compliance work.',
  },
  {
    when: (i) => i.costOptimization >= 8 && i.scalability >= 7 && i.dataSensitivity <= 5,
    note: 'Cost-focused with spiky, non-sensitive load → Public cloud’s pay-per-use model wins.',
  },
];

function recommendDeployment(rawInputs) {
  const inputs = normalizeInputs(rawInputs, DEPLOY_CRITERIA, 'deployment');
  let ranked = scoreOptions(DEPLOY_CRITERIA, inputs, DEPLOY_OPTIONS);
  const ruleNotes = DEPLOY_RULES.filter((r) => r.when(inputs)).map((r) => r.note);

  ranked = ranked.map((r) => ({ ...r, ruleBonus: 0 }));
  if (ruleNotes.length > 0) {
    ranked[0].score = round(Math.min(100, ranked[0].score + 3), 1);
    ranked[0].ruleBonus = 3;
    ranked.sort((a, b) => b.score - a.score);
  }
  ranked = attachExtras(ranked, DEPLOY_OPTIONS);

  const winner = ranked[0];
  const runnerUp = ranked[1];
  return {
    type: 'deployment',
    criteria: DEPLOY_CRITERIA,
    inputs,
    ranked,
    winner,
    runnerUp,
    confidence: round(winner.score - runnerUp.score, 1),
    ruleNotes,
    meta: { engine: 'weighted scoring v1', note: 'Scores = Σ(your need × option fit) ÷ max possible, normalized to 100.' },
  };
}

module.exports = {
  recommendServiceModel,
  recommendDeployment,
  SERVICE_CRITERIA,
  SERVICE_OPTIONS,
  DEPLOY_CRITERIA,
  DEPLOY_OPTIONS,
};
