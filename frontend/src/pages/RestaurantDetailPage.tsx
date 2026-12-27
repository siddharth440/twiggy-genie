import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  MapPin,
  ShieldAlert,
  Star,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api';
import { DishCard } from '../components/DishCard';
import type { Dish, Restaurant } from '../types';
import { getCuisineImage } from '../utils/images';

interface RestaurantDetailPageProps {
  restaurantId: string;
  onBack: () => void;
  onAddToCart: (dish: Dish) => Promise<void>;
}

export function RestaurantDetailPage({
  restaurantId,
  onBack,
  onAddToCart,
}: RestaurantDetailPageProps) {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [canOrder, setCanOrder] = useState(true);
  const [closedNotice, setClosedNotice] = useState<string | null>(null);
  const [eta, setEta] = useState<{ distance_km: number; prep_minutes: number; travel_minutes: number; eta_minutes: number } | null>(null);
  const [vegFilter, setVegFilter] = useState('');
  const [jainOnly, setJainOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.getRestaurantMenu(restaurantId, {
        veg_type: vegFilter || undefined,
        jain_only: jainOnly,
      }),
      api.getEta(restaurantId),
    ])
      .then(([menuRes, etaRes]) => {
        setRestaurant(menuRes.restaurant);
        setDishes(menuRes.dishes);
        setCanOrder(menuRes.can_order);
        setClosedNotice(menuRes.closed_notice);
        setEta(etaRes);
      })
      .finally(() => setLoading(false));
  }, [restaurantId, vegFilter, jainOnly]);

  if (loading && !restaurant) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-56 animate-pulse rounded-3xl bg-slate-900" />
      </div>
    );
  }

  if (!restaurant) return null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        onClick={onBack}
        className="mb-5 inline-flex cursor-pointer items-center gap-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Restaurants
      </button>

      {/* Banner */}
      <div className="surface-card overflow-hidden rounded-3xl">
        <div className="relative h-52 w-full bg-slate-800 sm:h-64">
          <img
            src={getCuisineImage(restaurant.cuisine)}
            alt={restaurant.name}
            className={`h-full w-full object-cover ${restaurant.is_open ? 'opacity-80' : 'opacity-35 grayscale'}`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/45 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-orange-300">{restaurant.id}</span>
                <span className="rounded-md bg-slate-900/80 px-2 py-0.5 text-xs font-medium text-slate-200">
                  {restaurant.cuisine}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    restaurant.is_open
                      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/30'
                      : 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/30'
                  }`}
                >
                  {restaurant.is_open ? 'Open Now' : 'Closed'}
                </span>
              </div>
              <h1 className="mt-2 font-display text-3xl font-extrabold text-white">
                {restaurant.name}
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-300">{restaurant.description}</p>
            </div>

            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-slate-950/80 px-4 py-2.5 text-center ring-1 ring-slate-700/80">
                <div className="flex items-center gap-1 font-display text-lg font-bold text-amber-300">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {restaurant.rating.toFixed(1)}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Rating</div>
              </div>
              {eta && (
                <div className="rounded-2xl bg-slate-950/80 px-4 py-2.5 text-center ring-1 ring-slate-700/80">
                  <div className="flex items-center gap-1 font-display text-lg font-bold text-white">
                    <Clock className="h-4 w-4 text-orange-400" />
                    {eta.eta_minutes}m
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    {eta.distance_km} km away
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-slate-800 px-6 py-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-orange-400" />
            {restaurant.city} ({restaurant.lat.toFixed(3)}, {restaurant.lng.toFixed(3)})
          </span>
          <span>Hours: {restaurant.open_hours}</span>
          <span>Dishes: {restaurant.dish_count}</span>
          {restaurant.description_untrusted_flagged && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-medium text-amber-300 ring-1 ring-amber-500/30">
              <ShieldAlert className="h-3.5 w-3.5" />
              Untrusted prompt injection stripped from description
            </span>
          )}
        </div>
      </div>

      {closedNotice && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400" />
          <span>{closedNotice}</span>
        </div>
      )}

      {/* Menu filter pills */}
      <div className="mt-7 flex flex-wrap items-center gap-2">
        {[
          { val: '', label: 'All Dishes' },
          { val: 'veg', label: 'Veg Only' },
          { val: 'egg', label: 'Egg' },
          { val: 'nonveg', label: 'Non-Veg' },
        ].map((opt) => (
          <button
            key={opt.val}
            onClick={() => setVegFilter(opt.val)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              vegFilter === opt.val
                ? 'bg-orange-500 text-slate-950'
                : 'border border-slate-700 bg-slate-900/70 text-slate-300 hover:border-orange-500/40'
            }`}
          >
            {opt.label}
          </button>
        ))}

        <button
          onClick={() => setJainOnly((v) => !v)}
          className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
            jainOnly
              ? 'bg-teal-400 text-slate-950'
              : 'border border-slate-700 bg-slate-900/70 text-slate-300 hover:border-teal-400/40'
          }`}
        >
          Jain-Friendly
        </button>

        <span className="ml-auto text-xs text-slate-400">{dishes.length} dish(es)</span>
      </div>

      {/* Dishes grid */}
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {dishes.map((dish) => (
          <DishCard
            key={dish.id}
            dish={dish}
            onAddToCart={onAddToCart}
            disabled={!canOrder}
          />
        ))}
      </div>
    </div>
  );
}
