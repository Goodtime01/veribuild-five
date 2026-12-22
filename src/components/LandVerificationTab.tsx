'use client';

import { useState } from 'react';
import { MapPin } from 'lucide-react';

export function LandVerificationTab({
  landChecks,
  onCheckout,
}: {
  landChecks: any[];
  onCheckout: (payload: Record<string, unknown>) => void;
}) {
  const [city, setCity] = useState('Uyo, Akwa Ibom');

  return (
    <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <MapPin className="h-5 w-5 text-sky-400" />
        Pre-Purchase Land Verification ($99 – $199)
      </h2>
      <p className="text-xs text-slate-400">
        Verify Survey Plan, C of O, Omonile/Family ownership &amp; aerial drone video before buying.
      </p>

      <input
        value={city}
        onChange={(e) => setCity(e.target.value)}
        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
        placeholder="Plot City / LGA (e.g. Ibeju-Lekki, Lagos or Eket, Akwa Ibom)"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
          <div className="text-xs font-bold text-sky-400">BASIC CHECK • $99</div>
          <div className="mt-1 text-xl font-bold">₦155,000</div>
          <p className="mt-1 text-xs text-slate-400">
            Survey Charting + Registry C of O check + Omonile/Family status report.
          </p>
          <button
            onClick={() =>
              onCheckout({
                kind: 'land_verification',
                city,
                packageUsd: 99,
                amountNgn: 155000,
              })
            }
            className="mt-4 w-full rounded-lg bg-sky-600 py-2 text-xs font-semibold text-white hover:bg-sky-500"
          >
            Order $99 Verification
          </button>
        </div>

        <div className="rounded-xl border border-emerald-500/40 bg-slate-950 p-5">
          <div className="text-xs font-bold text-emerald-400">FULL DRONE CHECK • $199</div>
          <div className="mt-1 text-xl font-bold">₦310,000</div>
          <p className="mt-1 text-xs text-slate-400">
            Everything in Basic + On-site Surveyor Visit + 4K Aerial Drone Video of the Plot.
          </p>
          <button
            onClick={() =>
              onCheckout({
                kind: 'land_verification',
                city,
                packageUsd: 199,
                amountNgn: 310000,
              })
            }
            className="mt-4 w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            Order $199 Full + Drone
          </button>
        </div>
      </div>

      {landChecks.length > 0 && (
        <div className="space-y-2 border-t border-slate-800 pt-4">
          <h3 className="text-sm font-bold">Your Land Checks</h3>
          {landChecks.map((c) => (
            <div key={c.id} className="flex justify-between rounded-lg bg-slate-950 p-3 text-xs">
              <span>
                {c.city} (${c.packageUsd} Package)
              </span>
              <span className="uppercase text-amber-400">{c.status}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}