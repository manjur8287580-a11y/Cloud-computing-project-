import { NextResponse } from 'next/server';
import { recommendServiceModel, recommendDeployment } from '@/lib/advisor';
import { ValidationError } from '@/lib/validate';

export const dynamic = 'force-dynamic';

/**
 * POST /api/recommend
 * body: { type: "service-model" | "deployment", inputs: { criterion: 0..10 } }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const type = body?.type;
    const inputs = body?.inputs || {};

    if (type === 'service-model') {
      return NextResponse.json(recommendServiceModel(inputs));
    }
    if (type === 'deployment') {
      return NextResponse.json(recommendDeployment(inputs));
    }
    return NextResponse.json(
      { error: 'Unknown advisor type — use "service-model" or "deployment"' },
      { status: 400 }
    );
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message, fields: err.fields }, { status: 400 });
    }
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    console.error('[api/recommend]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
