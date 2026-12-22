import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { milestones, milestoneProofs, projects } from '@/db/schema';
import { haversineMeters } from '@/lib/penalty-engine';

const ProofSchema = z.object({
  videoUrl: z.string().url(),
  sha256Hash: z.string().length(64),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  deviceCapturedAt: z.string().datetime(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: milestoneId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = ProofSchema.parse(await req.json());

  const ageMs = Date.now() - new Date(parsed.deviceCapturedAt).getTime();
  if (ageMs > 15 * 60 * 1000 || ageMs < -120_000) {
    return NextResponse.json(
      { error: 'TIME_LOCK_FAILED: Pre-recorded or gallery videos are blocked.' },
      { status: 400 }
    );
  }

  const [milestone] = await db
    .select()
    .from(milestones)
    .where(eq(milestones.id, milestoneId));
  if (!milestone) return NextResponse.json({ error: 'Milestone not found' }, { status: 404 });

  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, milestone.projectId));
  if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });

  const distance = haversineMeters(
    project.siteLat,
    project.siteLng,
    parsed.lat,
    parsed.lng
  );
  if (distance > project.geofenceRadiusMeters) {
    return NextResponse.json(
      {
        error: `GEOFENCE_VIOLATION: Camera is ${Math.round(distance)}m away from the site pin (max ${project.geofenceRadiusMeters}m).`,
      },
      { status: 403 }
    );
  }

  const [proof] = await db
    .insert(milestoneProofs)
    .values({
      milestoneId,
      uploadedBy: session.user.id,
      videoR2Key: parsed.videoUrl,
      sha256Hash: parsed.sha256Hash,
      capturedLat: parsed.lat,
      capturedLng: parsed.lng,
      distanceFromSiteMeters: Math.round(distance),
      isWithinGeofence: true,
      deviceCapturedAt: new Date(parsed.deviceCapturedAt),
    })
    .returning();

  await db
    .update(milestones)
    .set({ status: 'proof_submitted' })
    .where(eq(milestones.id, milestoneId));

  return NextResponse.json({ proof, distanceMeters: Math.round(distance) });
}