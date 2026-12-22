import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { projects, siteCameras } from '@/db/schema';

const CameraSchema = z.object({
  projectId: z.string().uuid(),
  deviceSerial: z.string().min(4),
  hlsStreamUrl: z.string().url(),
});

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = CameraSchema.parse(await req.json());
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, body.projectId));

  if (!project || project.ownerId !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const [camera] = await db
    .insert(siteCameras)
    .values({
      projectId: body.projectId,
      deviceSerial: body.deviceSerial,
      hlsStreamUrl: body.hlsStreamUrl,
      solarBatteryPercent: 94,
      isSubscriptionActive: false,
    })
    .returning();

  return NextResponse.json({ camera }, { status: 201 });
}