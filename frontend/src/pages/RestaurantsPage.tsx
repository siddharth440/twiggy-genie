import { Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api';
import { RestaurantCard } from '../components/RestaurantCard';
import type { MetaResponse, Restaurant } from '../types';

interface RestaurantsPageProps {
  meta: MetaResponse | null;
  onSelectRestaurant: (id: string) => void;
}

export function RestaurantsPage({ meta, onSelectRestaurant }: RestaurantsPageProps) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [priceBand, setPriceBand] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      api
        .getRestaurants({
          query: query || undefined,
          city: city || undefined,
          cuisine: cuisine || undefined,
          price_band: priceBand ? Number(priceBand) : undefined,
          only_open: onlyOpen,
          limit: 120,
        })
        .then(setRestaurants)
        .finally(() => setLoading(false));
    }, 150);
    return () => clearTimeout(timer);
  }, [query, city, cuisine, priceBand, onlyOpen]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-white">Explore Restaurants</h1>
          <p className="mt-1 text-sm text-slate-400">
            Showing {restaurants.length} of {meta?.stats.restaurants_total ?? 120} restaurants across 6 cities.
            Closed kitchens are clearly marked and blocked from ordering.
          </p>
        </div>
      </div>

      {/* Filters bar */}
      <div className="surface-card mt-6 grid gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, cuisine, or ID (R001)..."
            className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-orange-500/60 focus:outline-none"
          />
        </div>

        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-200 focus:border-orange-500/60 focus:outline-none"
        >
          <option value="">All Cities</option>
          {(meta?.cities || []).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={cuisine}
          onChange={(e) => setCuisine(e.target.value)}
          className="rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-200 focus:border-orange-500/60 focus:outline-none"
        >
          <option value="">All Cuisines</option>
          {(meta?.cuisines || []).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={priceBand}
          onChange={(e) => setPriceBand(e.target.value)}
          className="rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-200 focus:border-orange-500/60 focus:outline-none"
        >
          <option value="">Any Price</option>
          <option value="1">₹ Budget</option>
          <option value="2">₹₹ Moderate</option>
          <option value="3">₹₹₹ Premium</option>
        </select>

        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2.5 text-sm text-slate-200">
          <input
            type="checkbox"
            checked={onlyOpen}
            onChange={(e) => setOnlyOpen(e.target.checked)}
            className="h-4 w-4 accent-orange-500"
          />
          <SlidersHorizontal className="h-3.5 w-3.5 text-orange-400" />
          Open only
        </label>
      </div>

      {/* Results grid */}
      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60" />
          ))}
        </div>
      ) : restaurants.length === 0 ? (
        <div className="surface-card mt-8 rounded-2xl p-12 text-center">
          <p className="text-base font-semibold text-white">No restaurants match those filters.</p>
          <p className="mt-1 text-sm text-slate-400">Try clearing the city, cuisine, or search query.</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((r) => (
            <RestaurantCard key={r.id} restaurant={r} onSelect={onSelectRestaurant} />
          ))}
        </div>
      )}
    </div>
  );
}
