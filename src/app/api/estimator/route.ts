import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { materialPrices } from '@/db/schema';

const QuerySchema = z.object({
  prompt: z.string().min(3).max(200),
  city: z.enum(['Lagos (Lekki)', 'Abuja', 'Uyo']).default('Lagos (Lekki)'),
});

export async function POST(req: Request) {
  try {
    const { prompt, city } = QuerySchema.parse(await req.json());
    const prices = await db
      .select()
      .from(materialPrices)
      .where(eq(materialPrices.city, city));

    const cementBag =
      (prices.find((p) => p.materialName.includes('Cement'))?.priceMinor ?? 800000) / 100;
    const ironTon =
      (prices.find((p) => p.materialName.includes('Iron Rod'))?.priceMinor ?? 116000000) / 100;

    const lower = prompt.toLowerCase();
    const bedroomMatch = lower.match(/(\d+)\s*-?\s*bed/);
    const bedrooms = bedroomMatch ? Math.min(Math.max(Number(bedroomMatch[1]), 1), 8) : 4;
    const isDuplex = lower.includes('duplex') || lower.includes('storey');
    const scale = (bedrooms / 4) * (isDuplex ? 1.45 : 1.0);

    const cementBagsNeeded = Math.round(1400 * scale);
    const ironTonsNeeded = Number((8.5 * scale).toFixed(1));
    const materialBase = cementBagsNeeded * cementBag + ironTonsNeeded * ironTon;
    const totalNgn = Math.round(materialBase * 3.15);

    const milestones = [
      { stage: 'foundation', ratio: 0.22, weeks: 3, note: 'Excavation, blinding, reinforcement & German floor' },
      { stage: 'blockwork', ratio: 0.24, weeks: 4, note: 'Walling, lintels, columns & first-floor decking' },
      { stage: 'roofing', ratio: 0.16, weeks: 2, note: 'Wood/steel trusses & stone-coated/long-span sheets' },
      { stage: 'plastering', ratio: 0.15, weeks: 3, note: 'MEP piping, electrical rough-in & internal/external render' },
      { stage: 'finishing', ratio: 0.23, weeks: 5, note: 'Tiles, POP ceiling, sanitary wares, doors & painting' },
    ].map((m) => ({
      stage: m.stage,
      estimated_ngn: Math.round(totalNgn * m.ratio),
      duration_weeks: m.weeks,
      note: m.note,
    }));

    return NextResponse.json({
      city,
      prompt,
      total_ngn: totalNgn,
      cement_bags_est: cementBagsNeeded,
      iron_tons_est: ironTonsNeeded,
      milestones,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Estimator error' },
      { status: 400 }
    );
  }
}