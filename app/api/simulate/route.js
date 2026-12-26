import { NextResponse } from 'next/server';
import { simulateScaling } from '@/lib/scaling';
import { ValidationError } from '@/lib/validate';

export const dynamic = 'force-dynamic';

/** POST /api/simulate — auto scaling simulation. */
export async function POST(request) {
  try {
    const body = await request.json();
    const result = simulateScaling(body || {});
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message, fields: err.fields }, { status: 400 });
    }
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    console.error('[api/simulate]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
