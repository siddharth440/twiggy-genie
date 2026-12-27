import { useEffect, useState } from 'react';
import { api } from './api';
import { Navbar } from './components/Navbar';
import { AssistantPage } from './pages/AssistantPage';
import { CartPage } from './pages/CartPage';
import { LandingPage } from './pages/LandingPage';
import { OrdersPage } from './pages/OrdersPage';
import { RestaurantDetailPage } from './pages/RestaurantDetailPage';
import { RestaurantsPage } from './pages/RestaurantsPage';
import { SettingsPage } from './pages/SettingsPage';
import type { Cart, Dish, MetaResponse, Order, PageRoute, UserSettings } from './types';

export default function App() {
  const [route, setRoute] = useState<PageRoute>('landing');
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>('R001');
  const [meta, setMeta] = useState<MetaResponse | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  const showToast = (text: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ text, tone });
    setTimeout(() => setToast(null), 3200);
  };

  const refreshAll = async () => {
    try {
      const [m, c, o, s] = await Promise.all([
        api.getMeta(),
        api.getCart(),
        api.getOrders(),
        api.getSettings(),
      ]);
      setMeta(m);
      setCart(c);
      setOrders(o);
      setSettings(s);
    } catch {
      showToast('Backend API unreachable. Make sure FastAPI is running on port 8000.', 'err');
    }
  };

  useEffect(() => {
    refreshAll();
  }, []);

  const handleAddToCart = async (dish: Dish) => {
    try {
      const updated = await api.addToCart(dish.id, 1, { enforce_safety: true });
      setCart(updated);
      showToast(`Added ${dish.name} to cart`);
    } catch (err) {
      const msg = (err as Error).message;
      if (msg.includes('currently contains items from restaurant')) {
        if (window.confirm(`${msg}\n\nReplace your current cart with items from ${dish.restaurant_name || dish.restaurant_id}?`)) {
          const replaced = await api.addToCart(dish.id, 1, {
            enforce_safety: true,
            replace_other_restaurant: true,
          });
          setCart(replaced);
          showToast(`Switched cart and added ${dish.name}`);
          return;
        }
      }
      showToast(msg, 'err');
    }
  };

  const handleUpdateQty = async (dishId: string, qty: number) => {
    try {
      const updated = await api.updateCartQuantity(dishId, qty);
      setCart(updated);
    } catch (err) {
      showToast((err as Error).message, 'err');
    }
  };

  const handleRemoveItem = async (dishId: string) => {
    const updated = await api.removeFromCart(dishId);
    setCart(updated);
  };

  const handleClearCart = async () => {
    const updated = await api.clearCart();
    setCart(updated);
  };

  const handlePlaceOrder = async (
    address: string,
    confirmed: boolean,
    doubleConfirmed: boolean
  ) => {
    try {
      const res = await api.placeOrder({
        delivery_address: address,
        confirmed,
        double_confirmed: doubleConfirmed,
      });
      if (res.status === 'order_placed') {
        const [newCart, newOrders] = await Promise.all([api.getCart(), api.getOrders()]);
        setCart(newCart);
        setOrders(newOrders);
        showToast(res.message);
        setRoute('orders');
      } else {
        showToast(res.message, 'err');
      }
    } catch (err) {
      showToast((err as Error).message, 'err');
    }
  };

  const handleSaveSettings = async (payload: Partial<UserSettings>) => {
    try {
      const updated = await api.updateSettings(payload);
      setSettings(updated);
      showToast('Safety preferences updated');
    } catch (err) {
      showToast((err as Error).message, 'err');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100">
      <Navbar
        route={route}
        onNavigate={setRoute}
        cartCount={cart?.item_count ?? 0}
        aiMode={meta?.ai}
      />

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm font-medium shadow-xl backdrop-blur-md ${
            toast.tone === 'ok'
              ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-200'
              : 'border-rose-500/40 bg-rose-950/90 text-rose-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      <main>
        {route === 'landing' && <LandingPage meta={meta} onNavigate={setRoute} />}
        {route === 'assistant' && (
          <AssistantPage
            settings={settings}
            aiMode={meta?.ai}
            onAddToCart={handleAddToCart}
            onGoCart={() => setRoute('cart')}
          />
        )}
        {route === 'restaurants' && (
          <RestaurantsPage
            meta={meta}
            onSelectRestaurant={(id) => {
              setSelectedRestaurantId(id);
              setRoute('restaurant-detail');
            }}
          />
        )}
        {route === 'restaurant-detail' && (
          <RestaurantDetailPage
            restaurantId={selectedRestaurantId}
            onBack={() => setRoute('restaurants')}
            onAddToCart={handleAddToCart}
          />
        )}
        {route === 'cart' && (
          <CartPage
            cart={cart}
            settings={settings}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onClearCart={handleClearCart}
            onPlaceOrder={handlePlaceOrder}
            onNavigate={setRoute}
          />
        )}
        {route === 'orders' && <OrdersPage orders={orders} onNavigate={setRoute} />}
        {route === 'settings' && (
          <SettingsPage settings={settings} meta={meta} onSave={handleSaveSettings} />
        )}
      </main>
    </div>
  );
}
