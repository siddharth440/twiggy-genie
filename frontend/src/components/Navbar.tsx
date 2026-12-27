import {
  Bot,
  Home,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { AIMode, PageRoute } from '../types';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  route: PageRoute;
  onNavigate: (r: PageRoute) => void;
  cartCount: number;
  aiMode?: AIMode;
}

const NAV_ITEMS: { id: PageRoute; label: string; icon: typeof Home }[] = [
  { id: 'landing', label: 'Home', icon: Home },
  { id: 'assistant', label: 'AI Genie', icon: Bot },
  { id: 'restaurants', label: 'Restaurants', icon: Store },
  { id: 'orders', label: 'Orders', icon: Package },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Navbar({ route, onNavigate, cartCount, aiMode }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeRoute = route === 'restaurant-detail' ? 'restaurants' : route;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#0B1120]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          onClick={() => onNavigate('landing')}
          className="cursor-pointer text-left focus:outline-none"
        >
          <BrandLogo />
        </button>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeRoute === id;
            return (
              <button
                key={id}
                onClick={() => onNavigate(id)}
                className={`flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-orange-500/15 text-orange-400 ring-1 ring-orange-500/30'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          {aiMode && (
            <span
              className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium sm:inline-flex ${
                aiMode.mode === 'claude'
                  ? 'bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/30'
                  : 'bg-amber-500/10 text-amber-300 ring-1 ring-amber-500/30'
              }`}
              title={aiMode.label}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  aiMode.mode === 'claude' ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {aiMode.mode === 'claude' ? 'Claude Live' : 'Demo Mode'}
            </span>
          )}

          <button
            onClick={() => onNavigate('cart')}
            className={`relative flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
              route === 'cart'
                ? 'bg-orange-500 text-slate-950'
                : 'bg-slate-800/90 text-white ring-1 ring-slate-700 hover:border-orange-500/40 hover:bg-slate-800'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && (
              <span
                className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold ${
                  route === 'cart'
                    ? 'bg-slate-950 text-orange-400'
                    : 'bg-orange-500 text-slate-950'
                }`}
              >
                {cartCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-800 text-slate-300 hover:text-white md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-slate-800 bg-[#0B1120] px-4 py-3 md:hidden">
          <div className="grid gap-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeRoute === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    onNavigate(id);
                    setMobileOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                    active
                      ? 'bg-orange-500/15 text-orange-400'
                      : 'text-slate-300 hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
