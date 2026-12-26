import { NextResponse } from 'next/server';
import { pricingConfig } from '@/lib/pricing';
import { WORKLOAD_PRESETS } from '@/lib/calculator';
import { PATTERNS } from '@/lib/scaling';

export const dynamic = 'force-dynamic';

/** GET /api/pricing — expose the configurable pricing catalog + presets. */
export async function GET() {
  return NextResponse.json({
    currency: pricingConfig.currency,
    hoursPerMonth: pricingConfig.hoursPerMonth,
    regions: pricingConfig.regions,
    billingModels: Object.fromEntries(
      Object.entries(pricingConfig.billingModels).map(([k, v]) => [k, { label: v.label, discount: v.discount, note: v.note }])
    ),
    providers: Object.fromEntries(
      Object.entries(pricingConfig.providers).map(([id, p]) => [
        id,
        {
          name: p.name,
          fullName: p.fullName,
          color: p.color,
          storagePerGBMonth: p.storagePerGBMonth,
          bandwidthPerGB: p.bandwidthPerGB,
          freeEgressGB: p.freeEgressGB,
          instanceCount: p.instances.length,
          instances: p.instances,
        },
      ])
    ),
    workloadPresets: WORKLOAD_PRESETS,
    scalingPatterns: PATTERNS,
    meta: { note: 'Estimated list prices for demonstration — edit lib/pricing.js to configure.' },
  });
}
