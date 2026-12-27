import {
  ArrowRight,
  Bot,
  Check,
  Copy,
  ShieldCheck,
  Sparkles,
  Store,
  Terminal,
  Timer,
  UtensilsCrossed,
} from 'lucide-react';
import { useState } from 'react';
import type { MetaResponse, PageRoute } from '../types';

interface LandingPageProps {
  meta: MetaResponse | null;
  onNavigate: (route: PageRoute) => void;
}

const MCP_SNIPPET = `{
  "mcpServers": {
    "twiggy-genie": {
      "command": "python",
      "args": ["mcp_server/server.py"],
      "env": {
        "TWIGGY_DB_PATH": "data/twiggy_genie.db"
      }
    }
  }
}`;

const MCP_TOOLS = [
  'search_restaurants',
  'get_restaurant_details',
  'get_menu',
  'search_dishes',
  'get_dish_details',
  'check_dietary_constraints',
  'calculate_delivery_eta',
  'add_to_cart',
  'view_cart',
  'remove_from_cart',
  'update_cart_quantity',
  'place_order',
  'get_order_status',
];

export function LandingPage({ meta, onNavigate }: LandingPageProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(MCP_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-12 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="grid items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1.5 text-xs font-semibold text-orange-300">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Native Ordering · Powered by Model Context Protocol (MCP)
          </div>

          <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Your Cravings.{' '}
            <span className="text-orange-400">Your AI.</span>{' '}
            Your Food.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Order food in natural language right here on Twiggy Genie or directly from
            Claude Desktop and any MCP-compatible AI assistant — with strict dietary,
            allergen, budget, ETA, and prompt-injection safety built into every tool call.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              onClick={() => onNavigate('assistant')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-orange-500 px-6 py-3.5 text-sm font-bold text-slate-950 transition-colors hover:bg-orange-400"
            >
              <Bot className="h-4 w-4" />
              Start Ordering
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => onNavigate('restaurants')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-orange-500/40 hover:bg-slate-800"
            >
              <Store className="h-4 w-4 text-orange-400" />
              Explore Restaurants
            </button>
          </div>

          {/* Stats strip */}
          <div className="mt-10 grid max-w-xl grid-cols-3 gap-4 border-t border-slate-800 pt-6">
            <div>
              <div className="font-display text-2xl font-bold text-white">
                {meta?.stats.restaurants_total ?? 120}
              </div>
              <div className="text-xs text-slate-400">Restaurants · 6 Cities</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-white">
                {(meta?.stats.dishes_total ?? 3000).toLocaleString()}
              </div>
              <div className="text-xs text-slate-400">Verified Dishes</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-orange-400">13</div>
              <div className="text-xs text-slate-400">Live MCP Tools</div>
            </div>
          </div>
        </div>

        {/* Hero Visual Preview */}
        <div className="lg:col-span-5">
          <div className="surface-card overflow-hidden rounded-3xl p-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
              </div>
              <span className="font-mono text-[11px] text-slate-400">twiggy-genie · live preview</span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-orange-500/15 px-4 py-2.5 text-sm text-orange-100 ring-1 ring-orange-500/30">
                “Find me vegetarian biryani under ₹250 in Chennai, no peanuts.”
              </div>

              <div className="rounded-2xl rounded-tl-sm border border-slate-800 bg-slate-950/70 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  Verified Safe · VEG · Peanut-Free · Open Now
                </div>
                <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/80 p-3">
                  <div>
                    <div className="text-sm font-bold text-white">Veg Dum Biryani</div>
                    <div className="text-xs text-slate-400">Chennai · ETA ~28 min · Spice 3/5</div>
                  </div>
                  <div className="font-display text-base font-bold text-orange-400">₹215</div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px] text-slate-400">
                  <span className="rounded bg-slate-800 px-2 py-0.5">search_dishes()</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5">check_dietary_constraints()</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5">calculate_delivery_eta()</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="mt-20">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Engineered for Safe, Reliable AI Ordering
          </h2>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">
            Every constraint is enforced at the service and database layer—never left to prompt luck.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: 'Hard Dietary & Allergen Guards',
              body: 'Automatically respects Veg, Egg, Non-Veg, and Jain preferences while blocking all 7 allergens and neutralizing prompt injections inside restaurant descriptions.',
            },
            {
              icon: Timer,
              title: 'Coordinate-Based ETA Engine',
              body: 'Computes real delivery ETA from dish preparation time plus Haversine road-adjusted travel time using each restaurant’s exact latitude and longitude.',
            },
            {
              icon: UtensilsCrossed,
              title: 'Explicit Confirmation Protocol',
              body: 'Orders are never auto-placed. Every checkout requires explicit approval, and large orders above ₹2,000 enforce a second confirmation step.',
            },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="surface-card rounded-2xl p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400 ring-1 ring-orange-500/30">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mt-20">
        <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">How It Works</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-4">
          {[
            ['01', 'Set Safety Profile', 'Choose diet (Veg / Egg / Non-Veg / Jain), allergies, city, and budget.'],
            ['02', 'Ask in Natural Language', 'Type cravings in the AI Genie chat or via your MCP-connected assistant.'],
            ['03', 'Review Smart Cart', 'Verify dishes, fees, restaurant status, and prep + travel ETA breakdown.'],
            ['04', 'Confirm & Track', 'Explicitly confirm placement (2× above ₹2,000) and track live status.'],
          ].map(([step, title, desc]) => (
            <div key={step} className="surface-card rounded-2xl p-5">
              <span className="font-mono text-xs font-bold text-orange-400">STEP {step}</span>
              <h3 className="mt-2 font-display text-base font-bold text-white">{title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MCP Showcase */}
      <section className="surface-card mt-20 rounded-3xl p-6 sm:p-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-orange-300">
              <Terminal className="h-3.5 w-3.5" />
              Official Python MCP SDK · Stdio Server
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold text-white sm:text-3xl">
              Connect Any Compatible AI Assistant via MCP
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Run <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-orange-300">mcp_server/server.py</code> directly inside Claude Desktop or any MCP client. Both the web app and external assistants share the same SQLite database and safety rules.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {MCP_TOOLS.map((tool) => (
                <span
                  key={tool}
                  className="rounded-lg border border-slate-700/80 bg-slate-950/70 px-2.5 py-1 font-mono text-[11px] text-slate-200"
                >
                  {tool}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
              <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
                <span className="font-mono text-xs text-slate-400">
                  claude_desktop_config.json
                </span>
                <button
                  onClick={handleCopy}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-orange-200">
                {MCP_SNIPPET}
              </pre>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
