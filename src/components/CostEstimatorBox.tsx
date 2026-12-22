'use client';

import { useState } from 'react';
import { Calculator } from 'lucide-react';

export function CostEstimatorBox({ locationLabel }: { locationLabel: string }) {
  const [prompt, setPrompt] = useState('4-bedroom duplex');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function runEstimator(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/estimator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, location: locationLabel }),
      });
      setResult(await res.json());
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Calculator className="h-5 w-5 text-sky-400" />
        AI Cost Estimator ({locationLabel})
      </h2>

      <form onSubmit={runEstimator} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          placeholder="e.g. 4-bedroom duplex in Eket"
        />
        <button
          disabled={loading}
          className="rounded-lg bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-500"
        >
          {loading ? 'Calculating...' : 'Estimate Cost'}
        </button>
      </form>

      {result?.total_ngn && (
        <div className="mt-5 space-y-3">
          <div className="rounded-xl bg-slate-950 p-4">
            <div className="text-xs text-slate-400">Realistic Total ({result.location})</div>
            <div className="text-2xl font-bold text-emerald-400">
              ₦{Number(result.total_ngn).toLocaleString()}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Est. {result.cement_bags_est} bags cement • {result.iron_tons_est} tons iron rod
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-5">
            {result.milestones?.map((m: any) => (
              <div key={m.stage} className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                <div className="text-xs font-bold uppercase text-sky-400">{m.stage}</div>
                <div className="mt-1 font-semibold">
                  ₦{Number(m.estimated_ngn).toLocaleString()}
                </div>
                <div className="text-xs text-slate-500">{m.duration_weeks} wks</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}