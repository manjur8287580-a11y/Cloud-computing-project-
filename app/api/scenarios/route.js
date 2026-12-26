import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { ValidationError, str } from '@/lib/validate';

export const dynamic = 'force-dynamic';

/** GET /api/scenarios — list saved scenarios. */
export async function GET() {
  try {
    const scenarios = await db.listScenarios();
    return NextResponse.json({
      storage: db.storageMode(),
      count: scenarios.length,
      scenarios,
    });
  } catch (err) {
    console.error('[api/scenarios GET]', err);
    return NextResponse.json({ error: 'Failed to list scenarios' }, { status: 500 });
  }
}

/** POST /api/scenarios — create a scenario. body: { name, description?, data } */
export async function POST(request) {
  try {
    const body = await request.json();
    const name = str(body?.name, 'name', { min: 1, max: 120 });
    const description = str(body?.description, 'description', { required: false, max: 500 });
    const scenario = await db.createScenario({ name, description, data: body?.data });
    return NextResponse.json(scenario, { status: 201 });
  } catch (err) {
    if (err instanceof ValidationError || err?.status === 400) {
      return NextResponse.json({ error: err.message, fields: err.fields || {} }, { status: 400 });
    }
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    console.error('[api/scenarios POST]', err);
    return NextResponse.json({ error: 'Failed to create scenario' }, { status: 500 });
  }
}
