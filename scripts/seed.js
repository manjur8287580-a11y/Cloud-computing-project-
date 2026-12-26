'use strict';

/**
 * Seed CloudWise with realistic demo scenarios.
 * Works in both storage modes (PostgreSQL and JSON file store).
 * Existing scenarios with the same name are replaced, so re-running is safe.
 *
 *   npm run seed
 */

const db = require('../lib/db');

const SEEDS = [
  {
    name: 'Startup Web App — 3 servers',
    description:
      'Seed-stage SaaS: 3 × (2 vCPU / 4 GB) web tier, 100 GB storage, 500 GB monthly egress. Compares all four clouds on-demand in US East.',
    shareId: 'demo-startup',
    data: {
      calculator: {
        workloadType: 'web_app',
        serverCount: 3,
        vcpu: 2,
        ramGB: 4,
        storageGB: 100,
        bandwidthGB: 500,
        utilization: 60,
        pricingModel: 'on_demand',
        regionId: 'us-east',
      },
    },
  },
  {
    name: 'E-commerce Flash Sale — diurnal scaling',
    description:
      'Product-drop traffic: 120→900 rps over 24h, 15 min steps, fleet 2–15 × 120 rps with 30% headroom. Shows cost vs always-peak provisioning and SLA behaviour.',
    shareId: 'demo-flash-sale',
    data: {
      scaling: {
        pattern: 'diurnal',
        baseRps: 120,
        peakRps: 900,
        durationHours: 24,
        stepMinutes: 15,
        rpsPerInstance: 120,
        minInstances: 2,
        maxInstances: 15,
        headroomPercent: 30,
        scaleUpCooldownMin: 0,
        scaleDownCooldownMin: 15,
        instanceHourly: 0.0416,
        slaTargetPercent: 99.9,
        seed: 7,
      },
    },
  },
  {
    name: 'Fintech Compliance Workload',
    description:
      'Regulated fintech core: highly sensitive data, strict compliance, existing on-prem estate — points to Private/Hybrid cloud with IaaS-style control.',
    shareId: 'demo-fintech',
    data: {
      deployment: {
        dataSensitivity: 10,
        compliance: 10,
        costOptimization: 3,
        scalability: 4,
        existingInfra: 6,
        community: 2,
      },
      serviceModel: {
        control: 9,
        opsExpertise: 8,
        budgetTightness: 4,
        scalability: 5,
        speed: 3,
        customization: 7,
      },
    },
  },
  {
    name: 'CloudWise Full Demo (all modules)',
    description:
      'One scenario that exercises every module: 6-node microservices cluster + spiky traffic simulation + balanced service/deployment advisory. Great single link for judges.',
    shareId: 'demo-all-in-one',
    data: {
      calculator: {
        workloadType: 'microservices',
        serverCount: 6,
        vcpu: 2,
        ramGB: 8,
        storageGB: 60,
        bandwidthGB: 800,
        utilization: 55,
        pricingModel: 'reserved_1yr',
        regionId: 'eu-west',
      },
      scaling: {
        pattern: 'spiky',
        baseRps: 200,
        peakRps: 1600,
        durationHours: 24,
        stepMinutes: 15,
        rpsPerInstance: 150,
        minInstances: 2,
        maxInstances: 20,
        headroomPercent: 30,
        scaleUpCooldownMin: 0,
        scaleDownCooldownMin: 20,
        instanceHourly: 0.096,
        slaTargetPercent: 99.5,
        seed: 11,
      },
      serviceModel: {
        control: 5,
        opsExpertise: 5,
        budgetTightness: 6,
        scalability: 8,
        speed: 8,
        customization: 4,
      },
      deployment: {
        dataSensitivity: 5,
        compliance: 5,
        costOptimization: 8,
        scalability: 9,
        existingInfra: 3,
        community: 3,
      },
    },
  },
];

async function main() {
  console.log(`CloudWise seed → storage mode: ${db.storageMode()}`);
  const existing = await db.listScenarios();

  for (const seed of SEEDS) {
    const dupe = existing.find((s) => s.name === seed.name);
    if (dupe) {
      await db.deleteScenario(dupe.id);
      console.log(`  replaced: ${seed.name}`);
    }
    await db.createScenario(seed);
    console.log(`  seeded:   ${seed.name}  (share /s/${seed.shareId})`);
  }

  const after = await db.listScenarios();
  console.log(`Done — ${after.length} scenarios in the store.`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
