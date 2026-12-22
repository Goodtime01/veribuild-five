'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { HeartHandshake } from 'lucide-react';

export function HeavenAngelsTab({
  impactEntries,
  onCheckout,
  onMessage,
}: {
  impactEntries: any[];
  onCheckout: (payload: Record<string, unknown>) => void;
  onMessage: (msg: string) => void;
}) {
  const router = useRouter();
  const [cause, setCause] = useState('Community Borehole Project');
  const [amountNgn, setAmountNgn] = useState(50000);

  async function submitPledge(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/heaven-angels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cause, amountNgn: Number(amountNgn) }),
    });
    if (res.ok) {
      onMessage('Community impact entry recorded on Heaven & Angels Ledger!');
      router.refresh();
    }
  }

  return (
    <section className="space-y-5 rounded-2xl border border-amber-500/30 bg-slate-900 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-amber-300">
            <HeartHandshake className="h-5 w-5" />
            Heaven &amp; Angels Automated Community Ledger
          </h2>
          <p className="text-xs text-slate-400">
            Zero-leakage public ledger for community boreholes, schools, and church builds.
          </p>
        </div>
        <button
          onClick={() =>
            onCheckout({
              kind: 'subscription',
              plan: 'ngo_whitelabel_199',
              amountNgn: 310000,
            })
          }
          className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-500"
        >
          NGO / Church White-Label ($199/mo)
        </button>
      </div>

      <form onSubmit={submitPledge} className="grid gap-3 sm:grid-cols-3">
        <input
          required
          value={cause}
          onChange={(e) => setCause(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm sm:col-span-2"
          placeholder="Community Cause (e.g. Uyo Primary School Borehole)"
        />
        <div className="flex gap-2">
          <input
            required
            type="number"
            value={amountNgn}
            onChange={(e) => setAmountNgn(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
          <button className="shrink-0 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white">
            Log Pledge
          </button>
        </div>
      </form>

      <div className="space-y-2">
        {impactEntries.length === 0 ? (
          <p className="text-xs text-slate-400">
            No tithe/community allocations recorded yet. Release a milestone with 10% tithe or log a pledge above.
          </p>
        ) : (
          impactEntries.map((entry) => (
            <div key={entry.id} className="flex justify-between rounded-lg bg-slate-950 p-3 text-xs">
              <span>{entry.metadata?.cause ?? 'Community Impact Project'}</span>
              <span className="font-bold text-amber-300">
                ₦{(entry.amountMinor / 100).toLocaleString()}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}