import { NextRequest, NextResponse } from 'next/server';
import { getStoreData } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    const data = await getStoreData(userId, 30);

    if (data.length === 0) {
      return NextResponse.json({ metrics: null, products: [], history: [] });
    }

    const latest = data[0];
    return NextResponse.json({
      metrics: latest.metrics,
      products: (latest.products || []).slice(0, 10),
      history: data.map(d => ({ date: d.import_date, metrics: d.metrics })),
    });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
