import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { escrowLedger } from '@/db/schema';

const PledgeSchema = z.object({
  cause: z.string().min(3),
  amountNgn: z.number().positive(),
});

export async function GET() {
  const entries = await db
    .select()
    .from(escrowLedger)
    .where(eq(escrowLedger.entryType, 'tithe_community_impact'))
    .orderBy(desc(escrowLedger.createdAt))
    .limit(20);

  const totalMinor = entries.reduce((sum, e) => sum + e.amountMinor, 0);
  return NextResponse.json({ entries, totalNgn: Math.round(totalMinor / 100) });
}

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { cause, amountNgn } = PledgeSchema.parse(await req.json());
  const [entry] = await db
    .insert(escrowLedger)
    .values({
      entryType: 'tithe_community_impact',
      amountMinor: Math.round(amountNgn * 100),
      currency: 'NGN',
      metadata: { cause, donor: session.user.name },
    })
    .returning();

  return NextResponse.json({ entry }, { status: 201 });
}