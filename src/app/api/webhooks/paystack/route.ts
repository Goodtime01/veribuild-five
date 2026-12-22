import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { escrowLedger, landVerifications, milestones, projects, user } from '@/db/schema';

export const runtime = 'nodejs';

function isValidPaystackSignature(rawBody: string, signature: string | null): boolean {
  if (!signature || !process.env.PAYSTACK_SECRET_KEY) return false;
  const expected = crypto
    .createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
    .update(rawBody)
    .digest('hex');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  return sigBuf.length === expBuf.length && crypto.timingSafeEqual(expBuf, sigBuf);
}

export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-paystack-signature');

  if (!isValidPaystackSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid Paystack signature' }, { status: 401 });
  }

  const event = JSON.parse(rawBody);
  if (event.event !== 'charge.success') {
    return NextResponse.json({ received: true });
  }

  const ref = String(event.data?.reference ?? '');
  const meta = event.data?.metadata ?? {};

  const existing = await db
    .select({ id: escrowLedger.id })
    .from(escrowLedger)
    .where(eq(escrowLedger.externalRef, ref))
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json({ received: true, deduplicated: true });
  }

  if (meta.kind === 'milestone_escrow' && meta.milestoneId) {
    const principalMinor = Number(meta.principalMinor ?? 0);
    const feeMinor = Number(meta.feeMinor ?? 0);

    await db
      .update(milestones)
      .set({ status: 'funded', fundedMinor: principalMinor })
      .where(eq(milestones.id, meta.milestoneId));

    const [proj] = await db
      .select({ escrowHeldMinor: projects.escrowHeldMinor })
      .from(projects)
      .where(eq(projects.id, meta.projectId));

    if (proj) {
      await db
        .update(projects)
        .set({ escrowHeldMinor: proj.escrowHeldMinor + principalMinor })
        .where(eq(projects.id, meta.projectId));
    }

    await db.insert(escrowLedger).values([
      {
        projectId: meta.projectId,
        milestoneId: meta.milestoneId,
        entryType: 'escrow_deposit',
        amountMinor: principalMinor,
        externalRef: ref,
      },
      {
        projectId: meta.projectId,
        milestoneId: meta.milestoneId,
        entryType: 'platform_fee',
        amountMinor: feeMinor,
        externalRef: ref,
      },
    ]);
  } else if (meta.kind === 'subscription' && meta.userId && meta.plan) {
    await db
      .update(user)
      .set({ subscriptionTier: String(meta.plan) })
      .where(eq(user.id, String(meta.userId)));

    await db.insert(escrowLedger).values({
      entryType: 'platform_fee',
      amountMinor: Number(event.data.amount ?? 0),
      externalRef: ref,
      metadata: { kind: 'subscription', plan: meta.plan, userId: meta.userId },
    });
  } else if (meta.kind === 'land_verification' && meta.userId) {
    await db.insert(landVerifications).values({
      requesterId: String(meta.userId),
      city: String(meta.city ?? 'Nigeria'),
      packageUsd: Number(meta.packageUsd ?? 99),
      status: 'paid_in_progress',
    });

    await db.insert(escrowLedger).values({
      entryType: 'platform_fee',
      amountMinor: Number(event.data.amount ?? 0),
      externalRef: ref,
      metadata: { kind: 'land_verification', city: meta.city, packageUsd: meta.packageUsd },
    });
  } else if (meta.kind === 'marketplace_order') {
    await db.insert(escrowLedger).values({
      projectId: meta.projectId || null,
      entryType: 'marketplace_order',
      amountMinor: Number(event.data.amount ?? 0),
      externalRef: ref,
      metadata: {
        userId: meta.userId,
        itemName: meta.itemName,
        quantity: meta.quantity,
        deliveryAddress: meta.deliveryAddress,
        status: 'escrowed_awaiting_delivery_proof',
      },
    });
  }

  return NextResponse.json({ received: true });
}