import { NextResponse } from 'next/server';
import { db } from '@/db';
import { materialPrices } from '@/db/schema';

export async function GET() {
  const hasDbUrl = Boolean(process.env.DATABASE_URL);
  const hasSecret = Boolean(process.env.BETTER_AUTH_SECRET);
  const authUrl = process.env.BETTER_AUTH_URL || 'NOT_SET';

  try {
    const rows = await db.select().from(materialPrices).limit(1);
    return NextResponse.json({
      ok: true,
      hasDbUrl,
      hasSecret,
      authUrl,
      dbConnected: true,
      sampleCount: rows.length,
    });
  } catch (err: any) {
    return NextResponse.json({
      ok: false,
      hasDbUrl,
      hasSecret,
      authUrl,
      dbConnected: false,
      error: err?.cause?.message || err?.message || String(err),
    }, { status: 500 });
  }
}