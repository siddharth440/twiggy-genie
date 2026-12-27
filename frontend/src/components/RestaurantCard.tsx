import { Clock, MapPin, ShieldAlert, Star } from 'lucide-react';
import type { Restaurant } from '../types';
import { getCuisineImage } from '../utils/images';

interface RestaurantCardProps {
  restaurant: Restaurant;
  onSelect: (id: string) => void;
}

export function RestaurantCard({ restaurant, onSelect }: RestaurantCardProps) {
  const imgUrl = getCuisineImage(restaurant.cuisine);
  const priceLabel = '₹'.repeat(Math.max(1, Math.min(3, restaurant.price_band)));

  return (
    <button
      onClick={() => onSelect(restaurant.id)}
      className="surface-card surface-card-hover flex w-full cursor-pointer flex-col overflow-hidden rounded-2xl text-left focus:outline-none focus:ring-2 focus:ring-orange-500/50"
    >
      <div className="relative h-44 w-full overflow-hidden bg-slate-800">
        <img
          src={imgUrl}
          alt={restaurant.name}
          loading="lazy"
          className={`h-full w-full object-cover transition-transform duration-300 hover:scale-105 ${
            restaurant.is_open ? 'opacity-90' : 'opacity-40 grayscale'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />

        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 backdrop-blur-sm ${
              restaurant.is_open
                ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30'
                : 'bg-rose-500/15 text-rose-300 ring-rose-500/30'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                restaurant.is_open ? 'bg-emerald-400' : 'bg-rose-400'
              }`}
            />
            {restaurant.is_open ? 'Open Now' : 'Closed'}
          </span>
          {restaurant.description_untrusted_flagged && (
            <span
              title="Prompt injection neutralized in restaurant description"
              className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 ring-1 ring-amber-500/30 backdrop-blur-sm"
            >
              <ShieldAlert className="h-3 w-3" />
              Sanitized
            </span>
          )}
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
          <span className="rounded-md bg-slate-950/75 px-2 py-0.5 text-[11px] font-medium text-slate-200 ring-1 ring-slate-700/70 backdrop-blur-sm">
            {restaurant.cuisine}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/80 px-2.5 py-0.5 text-xs font-bold text-amber-300 ring-1 ring-slate-700/80 backdrop-blur-sm">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {restaurant.rating.toFixed(1)}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-base font-bold text-white">{restaurant.name}</h3>
          <span className="font-mono text-xs text-slate-500">{restaurant.id}</span>
        </div>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
          {restaurant.description}
        </p>

        <div className="mt-auto flex items-center justify-between pt-4 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-orange-400" />
            {restaurant.city}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            {restaurant.open_hours}
          </span>
          <span className="font-semibold text-orange-300">{priceLabel}</span>
        </div>
      </div>
    </button>
  );
}
