import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { db } from '@/db';
import { materialPrices } from '@/db/schema';
import { ShieldCheck, MapPin, Video, HardHat } from 'lucide-react';

async function LiveMaterialPrices() {
  await connection();
  let prices: (typeof materialPrices.$inferSelect)[] = [];
  let dbError = '';

  try {
    prices = await db.select().from(materialPrices);
  } catch (err: any) {
    console.error('Neon DB error:', err?.cause ?? err);
    dbError = err?.cause?.message || err?.message || 'Could not reach database';
  }

  if (dbError) {
    return (
      <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
        Database status: {dbError}
      </div>
    );
  }

  return (
    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {prices.map((item) => (
        <div
          key={item.id}
          className="rounded-xl border border-slate-800 bg-slate-900 p-4"
        >
          <div className="text-xs font-medium text-emerald-400">{item.city}</div>
          <div className="mt-1 font-semibold text-white">{item.materialName}</div>
          <div className="mt-2 text-2xl font-bold">
            ₦{(item.priceMinor / 100).toLocaleString()}
            <span className="text-sm font-normal text-slate-400"> / {item.unit}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-300">
          <ShieldCheck className="h-4 w-4" />
          Trust-as-a-Service • No Video Proof = No Money
        </div>

        <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-6xl">
          Build Back Home Without Getting Scammed.
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-400">
          Escrow-protected construction in Lagos, Uyo, Abuja, Ghana, Kenya &amp; Rwanda.
          Funds only leave escrow after GPS-stamped, time-locked video proof from your exact site pin.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            Start Protected Project
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
          >
            Open Dashboard
          </Link>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <Video className="h-6 w-6 text-emerald-400" />
            <h3 className="mt-3 font-semibold">GPS &amp; Time-Locked Proof</h3>
            <p className="mt-1 text-sm text-slate-400">
              No gallery uploads. Contractors must record live inside your site&apos;s 75m geofence.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <HardHat className="h-6 w-6 text-amber-400" />
            <h3 className="mt-3 font-semibold">Penalty Auto-Deductor</h3>
            <p className="mt-1 text-sm text-slate-400">
              Missed deadlines automatically slash contractor payouts per hour as liquidated damages.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <MapPin className="h-6 w-6 text-sky-400" />
            <h3 className="mt-3 font-semibold">Land Verification ($99–$199)</h3>
            <p className="mt-1 text-sm text-slate-400">
              Survey, C of O, Omonile/family clearance &amp; aerial drone video before you pay a kobo.
            </p>
          </div>
        </div>

        <section className="mt-14">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Live Material Price Tracker</h2>
            <span className="text-xs text-emerald-400">● Live from Neon Postgres</span>
          </div>

          <Suspense
            fallback={
              <div className="mt-5 text-sm text-slate-400">
                Loading live Lagos, Abuja &amp; Uyo prices...
              </div>
            }
          >
            <LiveMaterialPrices />
          </Suspense>
        </section>
      </div>
    </main>
  );
}