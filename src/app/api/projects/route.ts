import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { z } from 'zod';
import { eq, desc } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { projects, milestones } from '@/db/schema';

const CreateProjectSchema = z.object({
  title: z.string().min(3),
  city: z.string().min(2),
  address: z.string().min(4),
  siteLat: z.number(),
  siteLng: z.number(),
  tier: z.enum(['basic_2_5', 'pro_4_0', 'vip_6_0', 'co_building_estate']).default('pro_4_0'),
  totalBudgetNgn: z.number().positive(),
});

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const userProjects = await db
    .select()
    .from(projects)
    .where(eq(projects.ownerId, session.user.id))
    .orderBy(desc(projects.createdAt));

  return NextResponse.json({ projects: userProjects });
}

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = CreateProjectSchema.parse(await req.json());
  const totalBudgetMinor = Math.round(body.totalBudgetNgn * 100);

  const [project] = await db
    .insert(projects)
    .values({
      ownerId: session.user.id,
      title: body.title,
      city: body.city,
      address: body.address,
      siteLat: body.siteLat,
      siteLng: body.siteLng,
      tier: body.tier,
      totalBudgetMinor,
    })
    .returning();

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const stageTemplates = [
    { stage: 'foundation' as const, order: 1, title: 'Substructure & Foundation Slab', ratio: 0.22, days: 21 },
    { stage: 'blockwork' as const, order: 2, title: 'Superstructure Blockwork & Decking', ratio: 0.24, days: 49 },
    { stage: 'roofing' as const, order: 3, title: 'Roof Trusses & Covering', ratio: 0.16, days: 63 },
    { stage: 'plastering' as const, order: 4, title: 'Plastering, Electrical & Plumbing', ratio: 0.15, days: 84 },
    { stage: 'finishing' as const, order: 5, title: 'Tiling, POP, Doors & Handover', ratio: 0.23, days: 119 },
  ];

  const createdMilestones = await db
    .insert(milestones)
    .values(
      stageTemplates.map((s) => ({
        projectId: project.id,
        stage: s.stage,
        sequenceOrder: s.order,
        title: s.title,
        amountMinor: Math.round(totalBudgetMinor * s.ratio),
        deadlineAt: new Date(now + s.days * dayMs),
        status: s.order === 1 ? ('funded' as const) : ('locked' as const),
      }))
    )
    .returning();

  return NextResponse.json({ project, milestones: createdMilestones }, { status: 201 });
}