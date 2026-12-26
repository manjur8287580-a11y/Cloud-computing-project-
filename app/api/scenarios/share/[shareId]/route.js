import { NextResponse } from 'next/server';
import db from '@/lib/db';

export const dynamic = 'force-dynamic';

/** GET /api/scenarios/share/:shareId — resolve a shareable link. */
export async function GET(_request, { params }) {
  try {
    const scenario = await db.getScenarioByShareId(params.shareId);
    if (!scenario) return NextResponse.json({ error: 'Scenario not found' }, { status: 404 });
    return NextResponse.json(scenario);
  } catch (err) {
    console.error('[api/scenarios/share GET]', err);
    return NextResponse.json({ error: 'Failed to load shared scenario' }, { status: 500 });
  }
}
