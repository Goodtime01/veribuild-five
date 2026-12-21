'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { SitePinMap } from '@/components/SitePinMap';
import {
  Calculator,
  PlusCircle,
  Lock,
  CheckCircle2,
  LogOut,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

export function DashboardClient({
  user,
  initialProjects,
  initialMilestones,
}: {
  user: { name: string; email: string; role?: string };
  initialProjects: any[];
  initialMilestones: any[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState('4-Bedroom Duplex in Lekki Phase 1');
  const [city, setCity] = useState('Lagos (Lekki)');
  const [address, setAddress] = useState('Plot 14, Admiralty Way, Lekki');
  const [tier, setTier] = useState<'basic_2_5' | 'pro_4_0' | 'vip_6_0' | 'co_building_estate'>('pro_4_0');
  const [siteLat, setSiteLat] = useState(6.4474);
  const [siteLng, setSiteLng] = useState(3.4723);
  const [budget, setBudget] = useState(85000000);
  const [creating, setCreating] = useState(false);
  const [projectFeedback, setProjectFeedback] = useState('');

  const [estPrompt, setEstPrompt] = useState('4-bedroom duplex in Lekki');
  const [estCity, setEstCity] = useState<'Lagos (Lekki)' | 'Abuja' | 'Uyo'>('Lagos (Lekki)');
  const [estResult, setEstResult] = useState<any>(null);
  const [estimating, setEstimating] = useState(false);

  const cityCoords: Record<string, { lat: number; lng: number }> = {
    'Lagos (Lekki)': { lat: 6.4474, lng: 3.4723 },
    Abuja: { lat: 9.0765, lng: 7.3986 },
    Uyo: { lat: 5.0377, lng: 7.9128 },
  };

  function handleCityChange(selectedCity: string) {
    setCity(selectedCity);
    const coords = cityCoords[selectedCity];
    if (coords) {
      setSiteLat(coords.lat);
      setSiteLng(coords.lng);
    }
  }

  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setProjectFeedback('');
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          city,
          address,
          siteLat,
          siteLng,
          tier,
          totalBudgetNgn: Number(budget),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create project');
      setProjectFeedback('Plot locked & 5 escrow milestones created!');
      router.refresh();
    } catch (err) {
      setProjectFeedback(err instanceof Error ? err.message : 'Error creating project');
    } finally {
      setCreating(false);
    }
  }

  async function runEstimator(e: React.FormEvent) {
    e.preventDefault();
    setEstimating(true);
    try {
      const res = await fetch('/api/estimator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: estPrompt, city: estCity }),
      });
      setEstResult(await res.json());
    } finally {
      setEstimating(false);
    }
  }

  async function signOut() {
    await authClient.signOut();
    router.push('/login');
  }

  const activeProject = initialProjects[0];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-6 py-10 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            {user.role ?? 'diaspora_owner'} • No Video Proof = No Money
          </span>
          <h1 className="mt-2 text-2xl font-bold">Welcome, {user.name}</h1>
          <p className="text-xs text-slate-400">{user.email}</p>
        </div>
        <button
          onClick={signOut}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs hover:bg-slate-800"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </header>

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <PlusCircle className="h-5 w-5 text-emerald-400" />
          Pin Your Building Plot &amp; Lock 5 Escrow Milestones
        </h2>

        <form onSubmit={createProject} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm sm:col-span-2"
              placeholder="Project Title"
            />
            <select
              value={city}
              onChange={(e) => handleCityChange(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="Lagos (Lekki)">Lagos (Lekki)</option>
              <option value="Abuja">Abuja</option>
              <option value="Uyo">Uyo</option>
            </select>
            <input
              required
              type="number"
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              placeholder="Budget (NGN)"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <input
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm sm:col-span-2"
              placeholder="Plot Address / Estate Name"
            />
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value as typeof tier)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="basic_2_5">Basic Escrow (2.5% fee)</option>
              <option value="pro_4_0">Pro + QS + Drone (4% fee)</option>
              <option value="vip_6_0">VIP + Dedicated PM (6% fee)</option>
              <option value="co_building_estate">Co-Building Estate (10% fee)</option>
            </select>
            <div className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-400 flex items-center">
              Pin: {siteLat}, {siteLng}
            </div>
          </div>

          <SitePinMap
            lat={siteLat}
            lng={siteLng}
            interactive={true}
            onSelectLocation={(newLat, newLng) => {
              setSiteLat(newLat);
              setSiteLng(newLng);
            }}
          />

          {projectFeedback && (
            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <AlertCircle className="h-4 w-4" /> {projectFeedback}
            </div>
          )}

          <button
            disabled={creating}
            className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
          >
            {creating ? 'Creating Escrow Vault...' : 'Lock Plot Location & Create 5 Milestones'}
          </button>
        </form>
      </section>

      {activeProject && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs uppercase font-semibold text-emerald-400">
                Active Project • {activeProject.tier}
              </span>
              <h2 className="text-xl font-bold">{activeProject.title}</h2>
              <p className="text-xs text-slate-400">
                {activeProject.address} • {activeProject.city}
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400">Total Contract Budget</div>
              <div className="text-xl font-bold text-emerald-400">
                ₦{(activeProject.totalBudgetMinor / 100).toLocaleString()}
              </div>
            </div>
          </div>

          <SitePinMap
            lat={activeProject.siteLat}
            lng={activeProject.siteLng}
            radiusMeters={activeProject.geofenceRadiusMeters}
            interactive={false}
          />

          <div className="space-y-3">
            {initialMilestones.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-4"
              >
                <div>
                  <span className="text-xs font-bold uppercase text-emerald-400">
                    Stage {m.sequenceOrder}: {m.stage}
                  </span>
                  <div className="font-semibold">{m.title}</div>
                  <div className="text-xs text-slate-400">
                    Penalty Auto-Deductor: -0.25%/hr late (up to 25% slash)
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold">₦{(m.amountMinor / 100).toLocaleString()}</div>
                  <span className="inline-flex items-center gap-1 text-xs uppercase text-amber-400">
                    {m.status === 'released' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Lock className="h-3.5 w-3.5" />
                    )}
                    {m.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Calculator className="h-5 w-5 text-sky-400" />
          AI Cost Estimator (Grounded in Live Neon Prices)
        </h2>
        <form onSubmit={runEstimator} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <select
            value={estCity}
            onChange={(e) => setEstCity(e.target.value as typeof estCity)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          >
            <option value="Lagos (Lekki)">Lagos (Lekki)</option>
            <option value="Abuja">Abuja</option>
            <option value="Uyo">Uyo</option>
          </select>
          <input
            value={estPrompt}
            onChange={(e) => setEstPrompt(e.target.value)}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            placeholder="e.g. 4-bedroom duplex in Lekki"
          />
          <button
            disabled={estimating}
            className="rounded-lg bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-500"
          >
            {estimating ? 'Calculating...' : 'Estimate Cost'}
          </button>
        </form>

        {estResult?.total_ngn && (
          <div className="mt-5 space-y-3">
            <div className="rounded-xl bg-slate-950 p-4">
              <div className="text-xs text-slate-400">Realistic Total ({estResult.city})</div>
              <div className="text-2xl font-bold text-emerald-400">
                ₦{Number(estResult.total_ngn).toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-slate-400">
                Est. {estResult.cement_bags_est} bags cement • {estResult.iron_tons_est} tons iron rod
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-5">
              {estResult.milestones?.map((m: any) => (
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
    </div>
  );
}

export default DashboardClient;