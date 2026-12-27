import { CheckCircle2, Save, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { MetaResponse, UserSettings } from '../types';

interface SettingsPageProps {
  settings: UserSettings | null;
  meta: MetaResponse | null;
  onSave: (payload: Partial<UserSettings>) => Promise<void>;
}

const DIETS: { id: UserSettings['diet']; label: string; desc: string }[] = [
  { id: 'veg', label: 'Vegetarian', desc: 'Only veg dishes allowed' },
  { id: 'jain', label: 'Jain', desc: 'Strict Jain-friendly veg only' },
  { id: 'egg', label: 'Eggetarian', desc: 'Veg & egg dishes allowed' },
  { id: 'nonveg', label: 'Non-Veg', desc: 'All dishes allowed' },
];

export function SettingsPage({ settings, meta, onSave }: SettingsPageProps) {
  const [diet, setDiet] = useState<UserSettings['diet']>('veg');
  const [allergens, setAllergens] = useState<string[]>([]);
  const [city, setCity] = useState('Bengaluru');
  const [address, setAddress] = useState('');
  const [budget, setBudget] = useState(500);
  const [maxSpice, setMaxSpice] = useState(5);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) {
      setDiet(settings.diet);
      setAllergens(settings.allergens);
      setCity(settings.preferred_city);
      setAddress(settings.delivery_address);
      setBudget(settings.max_budget);
      setMaxSpice(settings.max_spice_level);
    }
  }, [settings]);

  const toggleAllergen = (a: string) => {
    setAllergens((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      diet,
      allergens,
      preferred_city: city,
      delivery_address: address,
      max_budget: Number(budget),
      max_spice_level: Number(maxSpice),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-white">Safety & Preferences</h1>
        <p className="mt-1 text-sm text-slate-400">
          Saved to SQLite and automatically enforced across the web UI, AI Genie chat, and MCP server tools.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="surface-card mt-6 space-y-6 rounded-3xl p-6 sm:p-8">
        {/* Diet */}
        <div>
          <label className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
            <ShieldCheck className="h-4 w-4 text-orange-400" />
            Dietary Preference
          </label>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DIETS.map((d) => (
              <button
                type="button"
                key={d.id}
                onClick={() => setDiet(d.id)}
                className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                  diet === d.id
                    ? 'border-orange-500 bg-orange-500/15 text-white'
                    : 'border-slate-700/80 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="text-sm font-bold">{d.label}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">{d.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Allergens */}
        <div>
          <label className="mb-3 block text-sm font-bold text-white">
            Allergens to Strictly Block
          </label>
          <div className="flex flex-wrap gap-2">
            {(meta?.allergens || ['dairy', 'egg', 'gluten', 'peanut', 'shellfish', 'soy', 'tree_nut']).map(
              (a) => {
                const active = allergens.includes(a);
                return (
                  <button
                    type="button"
                    key={a}
                    onClick={() => toggleAllergen(a)}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                      active
                        ? 'bg-rose-500 text-white ring-1 ring-rose-400'
                        : 'border border-slate-700 bg-slate-950/60 text-slate-300 hover:border-rose-500/50'
                    }`}
                  >
                    {a.replace('_', ' ')}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* City & Budget */}
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-bold text-white">Preferred City</label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2.5 text-sm text-white focus:border-orange-500/60 focus:outline-none"
            >
              {(meta?.cities || ['Bengaluru', 'Chennai', 'Delhi', 'Hyderabad', 'Mumbai', 'Pune']).map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-bold text-white">
              Default Max Budget per Dish (₹{budget})
            </label>
            <input
              type="range"
              min={100}
              max={1000}
              step={25}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="mt-2 w-full accent-orange-500"
            />
          </div>
        </div>

        {/* Spice */}
        <div>
          <label className="mb-1.5 block text-sm font-bold text-white">
            Max Spice Level ({maxSpice} / 5)
          </label>
          <input
            type="range"
            min={0}
            max={5}
            step={1}
            value={maxSpice}
            onChange={(e) => setMaxSpice(Number(e.target.value))}
            className="w-full max-w-sm accent-orange-500"
          />
        </div>

        {/* Address */}
        <div>
          <label className="mb-1.5 block text-sm font-bold text-white">Delivery Address</label>
          <textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            rows={2}
            className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2.5 text-sm text-white focus:border-orange-500/60 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-4 pt-2">
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-orange-400"
          >
            <Save className="h-4 w-4" />
            Save Preferences
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Preferences saved & active
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
