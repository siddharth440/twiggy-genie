import { CheckCircle2, Clock, MapPin, Package } from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Order, PageRoute } from '../types';

interface OrdersPageProps {
  orders: Order[];
  onNavigate: (r: PageRoute) => void;
}

export function OrdersPage({ orders, onNavigate }: OrdersPageProps) {
  const totalSpent = orders.reduce((acc, o) => acc + o.total, 0);
  const chartData = orders
    .slice(0, 8)
    .reverse()
    .map((o) => ({
      name: o.id.replace('ORD-', '#'),
      total: Math.round(o.total),
    }));

  if (orders.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="surface-card rounded-3xl p-12 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800 text-orange-400">
            <Package className="h-8 w-8" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-white">No Orders Yet</h1>
          <p className="mt-2 text-sm text-slate-400">
            Once you confirm an order through the web app or MCP assistant, it will appear here.
          </p>
          <button
            onClick={() => onNavigate('assistant')}
            className="mt-6 cursor-pointer rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400"
          >
            Start Ordering
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-white">Orders Dashboard</h1>
          <p className="mt-1 text-sm text-slate-400">
            {orders.length} order(s) placed · Total spent ₹{totalSpent.toFixed(0)}
          </p>
        </div>
      </div>

      {/* Spending chart */}
      {chartData.length > 0 && (
        <div className="surface-card mt-6 rounded-2xl p-5">
          <h2 className="mb-3 font-display text-sm font-bold text-slate-200">
            Recent Order Totals (₹)
          </h2>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total" fill="#f97316" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Orders list */}
      <div className="mt-6 space-y-4">
        {orders.map((order) => (
          <div key={order.id} className="surface-card rounded-2xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-orange-400">{order.id}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                    <CheckCircle2 className="h-3 w-3" />
                    {order.status.toUpperCase()}
                  </span>
                  {order.double_confirmed && (
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 ring-1 ring-amber-500/30">
                      2× Confirmed
                    </span>
                  )}
                </div>
                <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                  {order.restaurant_name} ({order.restaurant_id})
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-orange-400" />
                    ETA ~{order.eta_minutes} min ({order.distance_km} km)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-500" />
                    {order.delivery_address}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <div className="font-display text-xl font-bold text-white">
                  ₹{order.total.toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-500">
                  {new Date(order.created_at).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-800 pt-3">
              <div className="grid gap-1.5 text-xs text-slate-300 sm:grid-cols-2">
                {order.items.map((item) => (
                  <div key={item.dish_id} className="flex justify-between rounded-lg bg-slate-950/60 px-3 py-1.5">
                    <span>
                      {item.quantity} × {item.dish_name}
                    </span>
                    <span className="font-semibold text-slate-100">
                      ₹{item.line_total.toFixed(0)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
