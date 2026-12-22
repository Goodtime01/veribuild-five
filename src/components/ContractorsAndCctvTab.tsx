'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Award, BatteryCharging, ShieldAlert, ShieldCheck, Star, Video } from 'lucide-react';

export function ContractorsAndCctvTab({
  contractors,
  cameras,
  activeProjectId,
  onCheckout,
  onMessage,
}: {
  contractors: any[];
  cameras: any[];
  activeProjectId?: string;
  onCheckout: (payload: Record<string, unknown>) => void;
  onMessage: (msg: string) => void;
}) {
  const router = useRouter();
  const [serial, setSerial] = useState('VB-SOLAR-LAG-001');
  const [streamUrl, setStreamUrl] = useState('https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8');

  async function linkCamera(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProjectId) {
      onMessage('Create a project on the Escrow tab first before linking a camera.');
      return;
    }
    const res = await fetch('/api/cameras', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: activeProjectId, deviceSerial: serial, hlsStreamUrl: streamUrl }),
    });
    if (res.ok) {
      onMessage('Solar CCTV camera linked to your plot!');
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {/* Verified Contractor Leaderboard */}
      <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Award className="h-5 w-5 text-emerald-400" />
            Verified Contractor Scoreboard (Uber-Style Ranking)
          </h2>
          <p className="text-xs text-slate-400">
            Ranked by On-Time Delivery (40%), QS Quality (35%), and Price Honesty (25%). Bad actors drop automatically.
          </p>
        </div>

        <div className="space-y-3">
          {contractors.length === 0 ? (
            <p className="text-xs text-slate-400">
              No contractors signed up yet. Contractors who register on /login appear here automatically.
            </p>
          ) : (
            contractors.map((c, idx) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-400">#{idx + 1}</span>
                    <span className="font-semibold text-white">{c.name}</span>
                    {c.cacVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        <ShieldCheck className="h-3 w-3" /> CAC Verified
                      </span>
                    )}
                    {c.isSuspended && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-semibold text-red-300">
                        <ShieldAlert className="h-3 w-3" /> Pushed Down / Flagged
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    On-Time: {c.onTimePct}% • Milestones Completed: {c.completedMilestones ?? 0}
                  </div>
                </div>
                <div className="flex items-center gap-1 text-lg font-bold text-amber-400">
                  <Star className="h-4 w-4 fill-amber-400" />
                  {c.rating.toFixed(2)}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Solar CCTV Viewer ($15/mo) */}
      <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Video className="h-5 w-5 text-sky-400" />
              Live Solar Site Camera ($15/month)
            </h2>
            <p className="text-xs text-slate-400">
              4G solar-powered CCTV mounted on site for 24/7 live viewing from abroad.
            </p>
          </div>
          <button
            onClick={() =>
              onCheckout({ kind: 'subscription', plan: 'solar_cctv_15', amountNgn: 24000 })
            }
            className="rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500"
          >
            Subscribe Solar CCTV ($15/mo)
          </button>
        </div>

        <form onSubmit={linkCamera} className="grid gap-3 sm:grid-cols-3">
          <input
            required
            value={serial}
            onChange={(e) => setSerial(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs"
            placeholder="Camera Serial (e.g. VB-SOLAR-001)"
          />
          <input
            required
            value={streamUrl}
            onChange={(e) => setStreamUrl(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs"
            placeholder="Camera Stream URL"
          />
          <button className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700">
            Link Site Camera
          </button>
        </form>

        {cameras.map((cam) => (
          <div key={cam.id} className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-sky-300">● LIVE CAM: {cam.deviceSerial}</span>
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <BatteryCharging className="h-4 w-4" /> Solar Battery: {cam.solarBatteryPercent ?? 94}%
              </span>
            </div>
            <video
              controls
              playsInline
              muted
              className="w-full rounded-lg border border-slate-800 bg-black max-h-64"
              src={cam.hlsStreamUrl}
            />
          </div>
        ))}
      </section>
    </div>
  );
}