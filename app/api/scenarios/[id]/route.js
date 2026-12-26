import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { ValidationError, str } from '@/lib/validate';

export const dynamic = 'force-dynamic';

/** GET /api/scenarios/:id */
export async function GET(_request, { params }) {
  try {
    const scenario = await db.getScenario(params.id);
    if (!scenario) return NextResponse.json({ error: 'Scenario not found' }, { status: 404 });
    return NextResponse.json(scenario);
  } catch (err) {
    console.error('[api/scenarios/:id GET]', err);
    return NextResponse.json({ error: 'Failed to load scenario' }, { status: 500 });
  }
}

/** PATCH /api/scenarios/:id — update name/description/data. */
export async function PATCH(request, { params }) {
  try {
    const body = await request.json();
    const patch = {};
    if (body?.name !== undefined) patch.name = str(body.name, 'name', { min: 1, max: 120 });
    if (body?.description !== undefined) patch.description = str(body.description, 'description', { required: false, max: 500 });
    if (body?.data !== undefined) patch.data = body.data;

    const scenario = await db.updateScenario(params.id, patch);
    if (!scenario) return NextResponse.json({ error: 'Scenario not found' }, { status: 404 });
    return NextResponse.json(scenario);
  } catch (err) {
    if (err instanceof ValidationError || err?.status === 400) {
      return NextResponse.json({ error: err.message, fields: err.fields || {} }, { status: 400 });
    }
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    console.error('[api/scenarios/:id PATCH]', err);
    return NextResponse.json({ error: 'Failed to update scenario' }, { status: 500 });
  }
}

/** PUT behaves like PATCH for convenience. */
export const PUT = PATCH;

/** DELETE /api/scenarios/:id */
export async function DELETE(_request, { params }) {
  try {
    const ok = await db.deleteScenario(params.id);
    if (!ok) return NextResponse.json({ error: 'Scenario not found' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[api/scenarios/:id DELETE]', err);
    return NextResponse.json({ error: 'Failed to delete scenario' }, { status: 500 });
  }
}
