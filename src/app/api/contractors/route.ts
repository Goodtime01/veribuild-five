import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { contractorScores, user } from '@/db/schema';

export async function GET() {
  const contractors = await db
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
    .where(eq(user.role, 'contractor'));

  const ranked = contractors
    .map((c) => {
      const completed = c.completedMilestones ?? 0;
      const onTime = c.onTimeMilestones ?? 0;
      const onTimeScore = completed === 0 ? 5.0 : (onTime / completed) * 5.0;
      const qs = Number(c.avgQsQuality ?? 5.0);
      const honesty = Number(c.priceHonestyScore ?? 5.0);
      const rating = Number((onTimeScore * 0.4 + qs * 0.35 + honesty * 0.25).toFixed(2));
      return { ...c, rating, onTimePct: completed === 0 ? 100 : Math.round((onTime / completed) * 100) };
    })
    .sort((a, b) => Number(a.isSuspended ?? false) - Number(b.isSuspended ?? false) || b.rating - a.rating);

  return NextResponse.json({ contractors: ranked });
}