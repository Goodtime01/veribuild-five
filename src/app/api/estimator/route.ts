import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { materialPrices } from '@/db/schema';

const QuerySchema = z.object({
  prompt: z.string().min(3).max(200),
  location: z.string().min(2).default('Nigeria - Lagos - Eti Osa'),
});

// Regional haulage & labor index compared to Lagos baseline
function getRegionalMultiplier(location: string): number {
  const loc = location.toLowerCase();
  if (loc.includes('lagos') || loc.includes('abuja') || loc.includes('fct')) return 1.05;
  if (loc.includes('rivers') || loc.includes('akwa ibom') || loc.includes('delta') || loc.includes('bayelsa')) return 1.0;
  if (loc.includes('ghana') || loc.includes('kenya') || loc.includes('rwanda')) return 1.08;
  return 0.92; // Other Nigerian states often have lower land-prep & sand/labor costs
}

export async function POST(req: Request) {
  try {
    const { prompt, location } = QuerySchema.parse(await req.json());
    const prices = await db.select().from(materialPrices);

    const cementBag =
      (prices.find((p) => p.materialName.includes('Cement'))?.priceMinor ?? 800000) / 100;
    const ironTon =
      (prices.find((p) => p.materialName.includes('Iron Rod'))?.priceMinor ?? 116000000) / 100;

    const lower = prompt.toLowerCase();
    const bedroomMatch = lower.match(/(\d+)\s*-?\s*bed/);
    const bedrooms = bedroomMatch ? Math.min(Math.max(Number(bedroomMatch[1]), 1), 10) : 4;
    const isDuplex = lower.includes('duplex') || lower.includes('storey') || lower.includes('terrace');
    const scale = (bedrooms / 4) * (isDuplex ? 1.45 : 1.0);
    const regionalFactor = getRegionalMultiplier(location);

    const cementBagsNeeded = Math.round(1400 * scale);
    const ironTonsNeeded = Number((8.5 * scale).toFixed(1));
    const materialBase = cementBagsNeeded * cementBag + ironTonsNeeded * ironTon;
    const totalNgn = Math.round(materialBase * 3.15 * regionalFactor);

    const milestones = [
      { stage: 'foundation', ratio: 0.22, weeks: 3 },
      { stage: 'blockwork', ratio: 0.24, weeks: 4 },
      { stage: 'roofing', ratio: 0.16, weeks: 2 },
      { stage: 'plastering', ratio: 0.15, weeks: 3 },
      { stage: 'finishing', ratio: 0.23, weeks: 5 },
    ].map((m) => ({
      stage: m.stage,
      estimated_ngn: Math.round(totalNgn * m.ratio),
      duration_weeks: m.weeks,
    }));

    return NextResponse.json({
      location,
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