import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { milestones, projects } from '@/db/schema';

const TIER_FEE_BPS: Record<string, number> = {
  basic_2_5: 250,
  pro_4_0: 400,
  vip_6_0: 600,
  co_building_estate: 1000,
};

const InitSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('milestone_escrow'),
    milestoneId: z.string().uuid(),
  }),
  z.object({
    kind: z.literal('subscription'),
    plan: z.enum(['diaspora_29', 'contractor_19', 'solar_cctv_15', 'ngo_whitelabel_199']),
    amountNgn: z.number().positive(),
  }),
  z.object({
    kind: z.literal('land_verification'),
    city: z.string().min(2),
    packageUsd: z.union([z.literal(99), z.literal(199)]),
    amountNgn: z.number().positive(),
  }),
]);

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = InitSchema.parse(await req.json());
  const reference = `VB_${Date.now()}_${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

  let amountMinor = 0;
  let metadata: Record<string, unknown> = { userId: session.user.id, kind: body.kind };

  if (body.kind === 'milestone_escrow') {
    const [milestone] = await db
      .select()
      .from(milestones)
      .where(eq(milestones.id, body.milestoneId));

    if (!milestone) return NextResponse.json({ error: 'Milestone not found' }, { status: 404 });

    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, milestone.projectId));

    if (!project || project.ownerId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const feeBps = TIER_FEE_BPS[project.tier] ?? 400;
    const feeMinor = Math.round((milestone.amountMinor * feeBps) / 10_000);
    amountMinor = milestone.amountMinor + feeMinor;

    metadata = {
      ...metadata,
      projectId: project.id,
      milestoneId: milestone.id,
      principalMinor: milestone.amountMinor,
      feeMinor,
    };
  } else if (body.kind === 'subscription') {
    amountMinor = Math.round(body.amountNgn * 100);
    metadata = { ...metadata, plan: body.plan };
  } else {
    amountMinor = Math.round(body.amountNgn * 100);
    metadata = { ...metadata, city: body.city, packageUsd: body.packageUsd };
  }

  const res = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: session.user.email,
      amount: amountMinor,
      currency: 'NGN',
      reference,
      callback_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?payment=success`,
      channels: ['card', 'bank', 'bank_transfer', 'ussd', 'mobile_money'],
      metadata,
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.status) {
    return NextResponse.json({ error: data.message || 'Paystack init failed' }, { status: 400 });
  }

  return NextResponse.json({
    authorizationUrl: data.data.authorization_url,
    reference: data.data.reference,
  });
}