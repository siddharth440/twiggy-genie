import { Clock, Flame, Plus, ShieldCheck, Star } from 'lucide-react';
import type { Dish } from '../types';
import { getDishImage } from '../utils/images';

interface DishCardProps {
  dish: Dish;
  onAddToCart: (dish: Dish) => void;
  disabled?: boolean;
  compact?: boolean;
}

const VEG_BADGE: Record<Dish['veg_type'], { label: string; dot: string; text: string }> = {
  veg: { label: 'Veg', dot: 'bg-emerald-400', text: 'text-emerald-300 ring-emerald-500/30 bg-emerald-500/10' },
  egg: { label: 'Egg', dot: 'bg-amber-400', text: 'text-amber-300 ring-amber-500/30 bg-amber-500/10' },
  nonveg: { label: 'Non-Veg', dot: 'bg-rose-400', text: 'text-rose-300 ring-rose-500/30 bg-rose-500/10' },
};

export function DishCard({ dish, onAddToCart, disabled = false, compact = false }: DishCardProps) {
  const badge = VEG_BADGE[dish.veg_type] || VEG_BADGE.veg;
  const imgUrl = getDishImage(dish.name, dish.cuisine);

  return (
    <div className="surface-card surface-card-hover flex flex-col overflow-hidden rounded-2xl">
      <div className={`relative w-full overflow-hidden bg-slate-800 ${compact ? 'h-32' : 'h-40'}`}>
        <img
          src={imgUrl}
          alt={dish.name}
          loading="lazy"
          className="h-full w-full object-cover opacity-90 transition-transform duration-300 hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 backdrop-blur-sm ${badge.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
            {badge.label}
          </span>
          {dish.jain_friendly && (
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/15 px-2 py-0.5 text-[11px] font-medium text-teal-300 ring-1 ring-teal-500/30 backdrop-blur-sm">
              <ShieldCheck className="h-3 w-3" />
              Jain
            </span>
          )}
        </div>
        <div className="absolute bottom-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-slate-950/80 px-2 py-0.5 text-xs font-semibold text-amber-300 ring-1 ring-slate-700/80 backdrop-blur-sm">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
          {dish.rating.toFixed(1)}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="font-display text-sm font-bold leading-snug text-white">
              {dish.name}
            </h4>
            {dish.restaurant_name && (
              <p className="mt-0.5 text-xs text-slate-400">
                {dish.restaurant_name}
                {dish.city ? ` · ${dish.city}` : ''}
              </p>
            )}
          </div>
          <span className="font-mono text-[11px] text-slate-500">{dish.id}</span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-orange-400" />
            {dish.eta_minutes ? `${dish.eta_minutes} min ETA` : `${dish.prep_minutes} min prep`}
          </span>
          <span className="inline-flex items-center gap-1" title={`Spice level ${dish.spice_level}/5`}>
            <Flame className={`h-3.5 w-3.5 ${dish.spice_level >= 3 ? 'text-orange-400' : 'text-slate-500'}`} />
            {dish.spice_level}/5
          </span>
        </div>

        {dish.allergens.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1">
            {dish.allergens.map((a) => (
              <span
                key={a}
                className="rounded-md bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-medium text-rose-300 ring-1 ring-rose-500/20"
              >
                {a}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between pt-4">
          <div>
            <span className="font-display text-lg font-bold text-white">₹{dish.price}</span>
          </div>
          <button
            onClick={() => onAddToCart(dish)}
            disabled={disabled}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-orange-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
          >
            <Plus className="h-3.5 w-3.5" />
            {disabled ? 'Closed' : 'Add'}
          </button>
        </div>
      </div>
    </div>
  );
}
