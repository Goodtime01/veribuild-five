import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { and, eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { escrowLedger, milestones, milestoneProofs, projects } from '@/db/schema';
import { calculateMilestoneSettlement } from '@/lib/penalty-engine';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: milestoneId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { includeTithe } = (await req.json().catch(() => ({}))) as { includeTithe?: boolean };

  const [milestone] = await db
    .select()
    .from(milestones)
    .where(eq(milestones.id, milestoneId));
  if (!milestone) return NextResponse.json({ error: 'Milestone not found' }, { status: 404 });
  if (milestone.status === 'released') {
    return NextResponse.json({ error: 'Already released' }, { status: 409 });
  }

  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, milestone.projectId));
  if (!project || project.ownerId !== session.user.id) {
    return NextResponse.json({ error: 'Only the project owner can approve release.' }, { status: 403 });
  }

  const [validProof] = await db
    .select()
    .from(milestoneProofs)
    .where(
      and(
        eq(milestoneProofs.milestoneId, milestoneId),
        eq(milestoneProofs.isWithinGeofence, true)
      )
    )
    .limit(1);

  if (!validProof) {
    return NextResponse.json(
      { error: 'NO_VIDEO_NO_MONEY: Geofence-verified video proof is required.' },
      { status: 400 }
    );
  }

  await db
    .update(milestoneProofs)
    .set({ ownerApproved: true })
    .where(eq(milestoneProofs.id, validProof.id));

  const settlement = calculateMilestoneSettlement({
    milestoneAmountMinor: milestone.amountMinor,
    deadlineAt: new Date(milestone.deadlineAt),
    proofSubmittedAt: new Date(validProof.serverReceivedAt),
    penaltyPerHourBps: milestone.penaltyPerHourBps,
    maxPenaltyBps: milestone.maxPenaltyBps,
    tithePercentBps: includeTithe ? 1000 : 0,
  });

  await db
    .update(milestones)
    .set({
      status: 'released',
      penaltyDeductedMinor: settlement.penaltyDeductedMinor,
      netPayoutMinor: settlement.contractorNetPayoutMinor,
      releasedAt: new Date(),
    })
    .where(eq(milestones.id, milestoneId));

  const ledgerEntries = [
    {
      projectId: project.id,
      milestoneId,
      entryType: 'milestone_release',
      amountMinor: settlement.contractorNetPayoutMinor,
      currency: project.currency,
      metadata: { hoursLate: settlement.hoursLate },
    },
  ];

  if (settlement.penaltyDeductedMinor > 0) {
    ledgerEntries.push({
      projectId: project.id,
      milestoneId,
      entryType: 'penalty_deduction',
      amountMinor: settlement.penaltyDeductedMinor,
      currency: project.currency,
      metadata: { hoursLate: settlement.hoursLate } as never,
    });
  }

  if (settlement.titheAllocatedMinor > 0) {
    ledgerEntries.push({
      projectId: project.id,
      milestoneId,
      entryType: 'tithe_community_impact',
      amountMinor: settlement.titheAllocatedMinor,
      currency: project.currency,
      metadata: { cause: 'Community Borehole & School Fund' } as never,
    });
  }

  await db.insert(escrowLedger).values(ledgerEntries);

  return NextResponse.json({ released: true, settlement });
}