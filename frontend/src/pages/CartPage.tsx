import {
  AlertTriangle,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { ConfirmOrderModal } from '../components/ConfirmOrderModal';
import type { Cart, PageRoute, UserSettings } from '../types';

interface CartPageProps {
  cart: Cart | null;
  settings: UserSettings | null;
  onUpdateQty: (dishId: string, qty: number) => Promise<void>;
  onRemoveItem: (dishId: string) => Promise<void>;
  onClearCart: () => Promise<void>;
  onPlaceOrder: (address: string, confirmed: boolean, doubleConfirmed: boolean) => Promise<void>;
  onNavigate: (r: PageRoute) => void;
}

export function CartPage({
  cart,
  settings,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onPlaceOrder,
  onNavigate,
}: CartPageProps) {
  const [address, setAddress] = useState(
    settings?.delivery_address || '100 Feet Road, Indiranagar, Bengaluru'
  );
  const [showConfirm, setShowConfirm] = useState(false);

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="surface-card rounded-3xl p-12 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-400">
            <ShoppingBag className="h-8 w-8" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-white">Your Smart Cart is Empty</h1>
          <p className="mt-2 text-sm text-slate-400">
            Ask Twiggy Genie for recommendations or browse restaurants to add dishes.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={() => onNavigate('assistant')}
              className="cursor-pointer rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400"
            >
              Ask AI Genie
            </button>
            <button
              onClick={() => onNavigate('restaurants')}
              className="cursor-pointer rounded-xl border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
            >
              Explore Restaurants
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-white">Smart Cart</h1>
          <p className="mt-1 text-sm text-slate-400">
            Ordering from <span className="font-semibold text-white">{cart.restaurant?.name}</span> ·{' '}
            {cart.restaurant?.city}
          </p>
        </div>
        <button
          onClick={onClearCart}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-rose-500/40 hover:text-rose-300"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Cart
        </button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Items */}
        <div className="space-y-3 lg:col-span-7">
          {cart.items.map((item) => (
            <div
              key={item.dish_id}
              className="surface-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4"
            >
              <div className="min-w-[180px] flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-display text-base font-bold text-white">
                    {item.dish_name}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">{item.dish_id}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="uppercase">{item.veg_type}</span>
                  {item.jain_friendly && <span className="text-teal-300">· Jain</span>}
                  <span>· ₹{item.price} each</span>
                  <span>· {item.prep_minutes}m prep</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center rounded-xl border border-slate-700 bg-slate-950/70">
                  <button
                    onClick={() => onUpdateQty(item.dish_id, item.quantity - 1)}
                    className="cursor-pointer p-2 text-slate-300 hover:text-white"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-8 text-center text-sm font-bold text-white">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => onUpdateQty(item.dish_id, item.quantity + 1)}
                    className="cursor-pointer p-2 text-slate-300 hover:text-white"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="w-20 text-right font-display text-base font-bold text-white">
                  ₹{item.line_total.toFixed(0)}
                </div>

                <button
                  onClick={() => onRemoveItem(item.dish_id)}
                  className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="surface-card rounded-3xl p-6">
            <h2 className="font-display text-lg font-bold text-white">Order Summary</h2>

            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs text-slate-300">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                  <Clock className="h-4 w-4" />
                  Estimated Delivery ETA
                </span>
                <span className="font-display text-base font-bold text-white">
                  {cart.eta_minutes} min
                </span>
              </div>
              <div className="mt-1.5 text-slate-400">
                {cart.prep_minutes ?? 18} min prep + {cart.travel_minutes ?? 12} min travel ({cart.distance_km} km)
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <MapPin className="h-3.5 w-3.5 text-orange-400" />
                Delivery Address
              </label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                rows={2}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-orange-500/60 focus:outline-none"
              />
            </div>

            <div className="mt-5 space-y-2.5 border-t border-slate-800 pt-4 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Subtotal</span>
                <span>₹{cart.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Delivery fee</span>
                <span>₹{cart.delivery_fee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Platform fee</span>
                <span>₹{cart.platform_fee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-3 font-display text-lg font-bold text-white">
                <span>Total</span>
                <span className="text-orange-400">₹{cart.total.toFixed(2)}</span>
              </div>
            </div>

            {cart.requires_double_confirmation && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  Large order above ₹{cart.large_order_threshold}. Double confirmation will be
                  required at checkout.
                </span>
              </div>
            )}

            <button
              onClick={() => setShowConfirm(true)}
              className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3.5 text-sm font-bold text-slate-950 transition-colors hover:bg-orange-400"
            >
              <ShieldCheck className="h-4 w-4" />
              Proceed to Confirm Order
            </button>
          </div>
        </div>
      </div>

      {showConfirm && (
        <ConfirmOrderModal
          cart={cart}
          deliveryAddress={address}
          onCancel={() => setShowConfirm(false)}
          onConfirm={async (confirmed, doubleConfirmed) => {
            await onPlaceOrder(address, confirmed, doubleConfirmed);
            setShowConfirm(false);
          }}
        />
      )}
    </div>
  );
}
