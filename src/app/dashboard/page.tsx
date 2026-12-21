import { Suspense } from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { eq, desc, asc } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { projects, milestones } from '@/db/schema';
import { DashboardClient } from '@/components/DashboardClient';

async function DashboardLoader() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect('/login');

  const userProjects = await db
    .select()
    .from(projects)
    .where(eq(projects.ownerId, session.user.id))
    .orderBy(desc(projects.createdAt));

  const projectMilestones = userProjects[0]
    ? await db
        .select()
        .from(milestones)
        .where(eq(milestones.projectId, userProjects[0].id))
        .orderBy(asc(milestones.sequenceOrder))
    : [];

  return (
    <DashboardClient
      user={session.user}
      initialProjects={userProjects}
      initialMilestones={projectMilestones}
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