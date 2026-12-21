import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { materialPrices } from './schema';

async function seed() {
  const sql = neon(process.env.DATABASE_URL!);
  const db = drizzle({ client: sql });

  const existing = await db.select().from(materialPrices).limit(1);
  if (existing.length > 0) {
    console.log('Material prices already seeded.');
    return;
  }

  await db.insert(materialPrices).values([
    { city: 'Lagos (Lekki)', materialName: 'Dangote Cement 42.5R (50kg)', unit: 'bag', priceMinor: 820000 },
    { city: 'Lagos (Lekki)', materialName: '12mm TMT Iron Rod', unit: 'ton', priceMinor: 118000000 },
    { city: 'Lagos (Lekki)', materialName: 'Granite (30 Tons)', unit: 'trip', priceMinor: 95000000 },
    { city: 'Lagos (Lekki)', materialName: 'Sharp Sand (20 Tons)', unit: 'trip', priceMinor: 38000000 },
    { city: 'Abuja', materialName: 'Dangote Cement 42.5R (50kg)', unit: 'bag', priceMinor: 790000 },
    { city: 'Abuja', materialName: '12mm TMT Iron Rod', unit: 'ton', priceMinor: 115000000 },
    { city: 'Abuja', materialName: 'Granite (30 Tons)', unit: 'trip', priceMinor: 78000000 },
    { city: 'Uyo', materialName: 'Dangote Cement 42.5R (50kg)', unit: 'bag', priceMinor: 805000 },
    { city: 'Uyo', materialName: '12mm TMT Iron Rod', unit: 'ton', priceMinor: 116500000 },
    { city: 'Uyo', materialName: 'Sharp Sand (20 Tons)', unit: 'trip', priceMinor: 29000000 },
  ]);

  console.log('Seeded live material prices for Lagos, Abuja, and Uyo.');
}

seed().catch(console.error);