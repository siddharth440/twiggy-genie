import { AlertTriangle, CheckCircle2, MapPin, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { Cart } from '../types';

interface ConfirmOrderModalProps {
  cart: Cart;
  deliveryAddress: string;
  onCancel: () => void;
  onConfirm: (confirmed: boolean, doubleConfirmed: boolean) => Promise<void>;
}

export function ConfirmOrderModal({
  cart,
  deliveryAddress,
  onCancel,
  onConfirm,
}: ConfirmOrderModalProps) {
  const isLarge = cart.requires_double_confirmation;
  const [step, setStep] = useState<1 | 2>(1);
  const [submitting, setSubmitting] = useState(false);

  const handlePrimary = async () => {
    if (isLarge && step === 1) {
      setStep(2);
      return;
    }
    setSubmitting(true);
    try {
      await onConfirm(true, isLarge);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="surface-card relative w-full max-w-md rounded-2xl p-6">
        <button
          onClick={onCancel}
          className="absolute right-4 top-4 cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${
              step === 2
                ? 'bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30'
                : 'bg-orange-500/15 text-orange-400 ring-1 ring-orange-500/30'
            }`}
          >
            {step === 2 ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <ShieldCheck className="h-5 w-5" />
            )}
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              {step === 2 ? 'Final Large-Order Confirmation' : 'Confirm Your Order'}
            </h3>
            <p className="text-xs text-slate-400">
              {isLarge
                ? `Step ${step} of 2 · Order exceeds ₹${cart.large_order_threshold}`
                : 'Explicit approval required before placing'}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Restaurant</span>
            <span className="font-semibold text-white">{cart.restaurant?.name}</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-slate-400">Items</span>
            <span className="font-medium text-slate-200">{cart.item_count} item(s)</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-slate-400">Estimated Delivery</span>
            <span className="font-medium text-emerald-300">~{cart.eta_minutes} min</span>
          </div>
          <div className="mt-2 flex items-start justify-between gap-4">
            <span className="inline-flex items-center gap-1 text-slate-400">
              <MapPin className="h-3.5 w-3.5" /> Address
            </span>
            <span className="text-right text-xs text-slate-200">{deliveryAddress}</span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3">
            <span className="font-semibold text-slate-200">Total Payable</span>
            <span className="font-display text-xl font-bold text-orange-400">
              ₹{cart.total.toFixed(2)}
            </span>
          </div>
        </div>

        {step === 2 && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
            This order is above <strong>₹{cart.large_order_threshold}</strong>. Please confirm a
            second time to authorize placement of <strong>₹{cart.total.toFixed(2)}</strong>.
          </div>
        )}

        <div className="mt-6 flex gap-3">
          <button
            onClick={onCancel}
            disabled={submitting}
            className="flex-1 cursor-pointer rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={handlePrimary}
            disabled={submitting}
            className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors ${
              step === 2
                ? 'bg-amber-400 hover:bg-amber-300'
                : 'bg-orange-500 hover:bg-orange-400'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting
              ? 'Placing...'
              : isLarge && step === 1
                ? 'Review & Confirm Again'
                : 'Yes, Place Order'}
          </button>
        </div>
      </div>
    </div>
  );
}
