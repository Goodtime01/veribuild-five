import { Suspense } from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { eq, desc, asc, inArray } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import {
  user,
  contractorScores,
  projects,
  milestones,
  milestoneProofs,
  materialPrices,
  landVerifications,
  escrowLedger,
  siteCameras,
} from '@/db/schema';
import { DashboardClient } from '@/components/DashboardClient';

async function DashboardLoader() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center text-slate-100">
        <h1 className="text-2xl font-bold">Sign in to access your Escrow Vault</h1>
        <Link
          href="/login"
          className="mt-6 rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
        >
          Go to Login / Sign Up
        </Link>
      </div>
    );
  }

  const [userProjects, prices, landChecks, impactEntries, marketOrders, rawContractors] =
    await Promise.all([
      db
        .select()
        .from(projects)
        .where(eq(projects.ownerId, session.user.id))
        .orderBy(desc(projects.createdAt)),
      db.select().from(materialPrices),
      db
        .select()
        .from(landVerifications)
        .where(eq(landVerifications.requesterId, session.user.id))
        .orderBy(desc(landVerifications.createdAt)),
      db
        .select()
        .from(escrowLedger)
        .where(eq(escrowLedger.entryType, 'tithe_community_impact'))
        .orderBy(desc(escrowLedger.createdAt))
        .limit(10),
      db
        .select()
        .from(escrowLedger)
        .where(eq(escrowLedger.entryType, 'marketplace_order'))
        .orderBy(desc(escrowLedger.createdAt))
        .limit(10),
      db
        .select({
          id: user.id,
          name: user.name,
          cacVerified: contractorScores.cacVerified,
          completedMilestones: contractorScores.completedMilestones,
          onTimeMilestones: contractorScores.onTimeMilestones,
          avgQsQuality: contractorScores.avgQsQuality,
          priceHonestyScore: contractorScores.priceHonestyScore,
          isSuspended: contractorScores.isSuspended,
        })
        .from(user)
        .leftJoin(contractorScores, eq(user.id, contractorScores.contractorId))
        .where(eq(user.role, 'contractor')),
    ]);

  const rankedContractors = rawContractors
    .map((c) => {
      const completed = c.completedMilestones ?? 0;
      const onTime = c.onTimeMilestones ?? 0;
      const onTimeScore = completed === 0 ? 5.0 : (onTime / completed) * 5.0;
      const rating = Number(
        (
          onTimeScore * 0.4 +
          Number(c.avgQsQuality ?? 5) * 0.35 +
          Number(c.priceHonestyScore ?? 5) * 0.25
        ).toFixed(2)
      );
      return { ...c, rating, onTimePct: completed === 0 ? 100 : Math.round((onTime / completed) * 100) };
    })
    .sort((a, b) => Number(a.isSuspended ?? false) - Number(b.isSuspended ?? false) || b.rating - a.rating);

  const projectMilestones = userProjects[0]
    ? await db
        .select()
        .from(milestones)
        .where(eq(milestones.projectId, userProjects[0].id))
        .orderBy(asc(milestones.sequenceOrder))
    : [];

  const milestoneIds = projectMilestones.map((m) => m.id);
  const [projectProofs, cameras] = await Promise.all([
    milestoneIds.length > 0
      ? db.select().from(milestoneProofs).where(inArray(milestoneProofs.milestoneId, milestoneIds))
      : Promise.resolve([]),
    userProjects[0]
      ? db.select().from(siteCameras).where(eq(siteCameras.projectId, userProjects[0].id))
      : Promise.resolve([]),
  ]);

  return (
    <DashboardClient
      user={session.user}
      initialProjects={userProjects}
      initialMilestones={projectMilestones}
      initialProofs={projectProofs}
      materialPrices={prices}
      landChecks={landChecks}
      impactEntries={impactEntries}
      marketOrders={marketOrders}
      contractors={rankedContractors}
      cameras={cameras}
    />
  );
}

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-slate-950">
      <Suspense fallback={<div className="p-10 text-slate-400">Loading VeriBuild Escrow Vault...</div>}>
        <DashboardLoader />
      </Suspense>
    </main>
  );
}