'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import NaijaStates from 'naija-state-local-government';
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

const INTERNATIONAL_HUBS: Record<
  string,
  { label: string; cities: Record<string, { lat: number; lng: number }> }
> = {
  Ghana: {
    label: 'Ghana',
    cities: {
      'Accra (East Legon)': { lat: 5.635, lng: -0.155 },
      'Accra (Tema)': { lat: 5.6698, lng: -0.0166 },
      Kumasi: { lat: 6.6885, lng: -1.6244 },
    },
  },
  Kenya: {
    label: 'Kenya',
    cities: {
      'Nairobi (Kilimani)': { lat: -1.2896, lng: 36.783 },
      'Nairobi (Westlands)': { lat: -1.2673, lng: 36.811 },
      Mombasa: { lat: -4.0435, lng: 39.6682 },
    },
  },
  Rwanda: {
    label: 'Rwanda',
    cities: {
      'Kigali (Nyarutarama)': { lat: -1.9441, lng: 30.104 },
      'Kigali (Kicukiro)': { lat: -1.984, lng: 30.108 },
    },
  },
  Global: {
    label: 'Other / Global Custom Pin',
    cities: {
      'Custom Map Location': { lat: 6.5244, lng: 3.3792 },
    },
  },
};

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
  const allNaijaStates = useMemo(() => NaijaStates.states(), []);

  const [country, setCountry] = useState<'Nigeria' | 'Ghana' | 'Kenya' | 'Rwanda' | 'Global'>(
    'Nigeria'
  );
  const [selectedState, setSelectedState] = useState('Akwa Ibom');
  const availableLgas = useMemo(() => {
    if (country !== 'Nigeria') return Object.keys(INTERNATIONAL_HUBS[country].cities);
    return NaijaStates.lgas(selectedState)?.lgas ?? [];
  }, [country, selectedState]);

  const [selectedLga, setSelectedLga] = useState('Uyo');
  const [title, setTitle] = useState('4-Bedroom Duplex Project');
  const [address, setAddress] = useState('Plot 14, Shelter Afrique Estate');
  const [tier, setTier] = useState<'basic_2_5' | 'pro_4_0' | 'vip_6_0' | 'co_building_estate'>(
    'pro_4_0'
  );
  const [siteLat, setSiteLat] = useState(5.0377);
  const [siteLng, setSiteLng] = useState(7.9128);
  const [budget, setBudget] = useState(65000000);
  const [creating, setCreating] = useState(false);
  const [projectFeedback, setProjectFeedback] = useState('');

  const [estPrompt, setEstPrompt] = useState('4-bedroom duplex');
  const [estResult, setEstResult] = useState<any>(null);
  const [estimating, setEstimating] = useState(false);

  async function flyMapToLocation(queryText: string) {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
          queryText
        )}`
      );
      const data = await res.json();
      if (data?.[0]) {
        setSiteLat(Number(Number(data[0].lat).toFixed(6)));
        setSiteLng(Number(Number(data[0].lon).toFixed(6)));
      }
    } catch {
      // Keep current coordinates if offline
    }
  }

  function handleCountryChange(newCountry: typeof country) {
    setCountry(newCountry);
    if (newCountry === 'Nigeria') {
      const lgas = NaijaStates.lgas('Lagos')?.lgas ?? ['Eti Osa'];
      setSelectedState('Lagos');
      setSelectedLga(lgas[0]);
      flyMapToLocation(`${lgas[0]}, Lagos, Nigeria`);
    } else {
      const firstCity = Object.keys(INTERNATIONAL_HUBS[newCountry].cities)[0];
      const coords = INTERNATIONAL_HUBS[newCountry].cities[firstCity];
      setSelectedState(newCountry);
      setSelectedLga(firstCity);
      setSiteLat(coords.lat);
      setSiteLng(coords.lng);
    }
  }

  function handleStateChange(newState: string) {
    setSelectedState(newState);
    const lgas = NaijaStates.lgas(newState)?.lgas ?? [];
    const firstLga = lgas[0] ?? '';
    setSelectedLga(firstLga);
    flyMapToLocation(`${firstLga}, ${newState}, Nigeria`);
  }

  function handleLgaChange(newLga: string) {
    setSelectedLga(newLga);
    if (country === 'Nigeria') {
      flyMapToLocation(`${newLga}, ${selectedState}, Nigeria`);
    } else {
      const coords = INTERNATIONAL_HUBS[country].cities[newLga];
      if (coords) {
        setSiteLat(coords.lat);
        setSiteLng(coords.lng);
      }
    }
  }

  const fullLocationLabel =
    country === 'Nigeria'
      ? `${selectedLga}, ${selectedState}, Nigeria`
      : `${selectedLga}, ${country}`;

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
          city: fullLocationLabel,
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
        body: JSON.stringify({ prompt: estPrompt, location: fullLocationLabel }),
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
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 text-slate-100">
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

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <PlusCircle className="h-5 w-5 text-emerald-400" />
          Pin Any Plot (All 774 Nigerian LGAs &amp; Beyond)
        </h2>

        <form onSubmit={createProject} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={country}
              onChange={(e) => handleCountryChange(e.target.value as typeof country)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            >
              <option value="Nigeria">Nigeria (All 36 States + FCT)</option>
              <option value="Ghana">Ghana</option>
              <option value="Kenya">Kenya</option>
              <option value="Rwanda">Rwanda</option>
              <option value="Global">Other / Global</option>
            </select>

            {country === 'Nigeria' ? (
              <select
                value={selectedState}
                onChange={(e) => handleStateChange(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              >
                {allNaijaStates.map((st) => (
                  <option key={st} value={st}>
                    {st} State
                  </option>
                ))}
              </select>
            ) : (
              <div className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-400">
                {INTERNATIONAL_HUBS[country].label}
              </div>
            )}

            <select
              value={selectedLga}
              onChange={(e) => handleLgaChange(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            >
              {availableLgas.map((lga) => (
                <option key={lga} value={lga}>
                  {lga}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              placeholder="Project Title"
            />
            <input
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              placeholder="Street / Community / Estate"
            />
            <input
              required
              type="number"
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              placeholder="Budget (NGN)"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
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
              Selected Area: {fullLocationLabel}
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
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-5">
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

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Calculator className="h-5 w-5 text-sky-400" />
          AI Cost Estimator ({fullLocationLabel})
        </h2>
        <form onSubmit={runEstimator} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            value={estPrompt}
            onChange={(e) => setEstPrompt(e.target.value)}
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
            placeholder="e.g. 4-bedroom duplex in Eket"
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
              <div className="text-xs text-slate-400">Realistic Total ({estResult.location})</div>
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