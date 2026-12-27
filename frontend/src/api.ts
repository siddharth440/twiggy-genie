import type {
  Cart,
  ChatMessage,
  Dish,
  MetaResponse,
  Order,
  Restaurant,
  UserSettings,
} from './types';

const API_BASE = '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) message = data.detail;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }
  return res.json();
}

export const api = {
  getMeta: () => request<MetaResponse>('/meta'),

  getRestaurants: (params: {
    city?: string;
    cuisine?: string;
    query?: string;
    min_rating?: number;
    price_band?: number;
    only_open?: boolean;
    limit?: number;
  }) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) sp.set(k, String(v));
    });
    return request<Restaurant[]>(`/restaurants?${sp.toString()}`);
  },

  getRestaurantMenu: (
    restaurantId: string,
    params: {
      veg_type?: string;
      jain_only?: boolean;
      exclude_allergens?: string[];
      max_price?: number;
      max_spice?: number;
    } = {}
  ) => {
    const sp = new URLSearchParams();
    if (params.veg_type) sp.set('veg_type', params.veg_type);
    if (params.jain_only) sp.set('jain_only', 'true');
    if (params.exclude_allergens?.length)
      sp.set('exclude_allergens', params.exclude_allergens.join(','));
    if (params.max_price) sp.set('max_price', String(params.max_price));
    if (params.max_spice !== undefined) sp.set('max_spice', String(params.max_spice));
    const q = sp.toString() ? `?${sp.toString()}` : '';
    return request<{
      restaurant: Restaurant;
      can_order: boolean;
      closed_notice: string | null;
      dishes: Dish[];
    }>(`/restaurants/${restaurantId}/menu${q}`);
  },

  getEta: (restaurantId: string) =>
    request<{
      restaurant_id: string;
      distance_km: number;
      prep_minutes: number;
      travel_minutes: number;
      eta_minutes: number;
    }>(`/eta/${restaurantId}`),

  getCart: () => request<Cart>('/cart'),

  addToCart: (
    dish_id: string,
    quantity = 1,
    opts?: { enforce_safety?: boolean; replace_other_restaurant?: boolean }
  ) =>
    request<Cart>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({
        dish_id,
        quantity,
        enforce_safety: opts?.enforce_safety ?? true,
        replace_other_restaurant: opts?.replace_other_restaurant ?? false,
      }),
    }),

  updateCartQuantity: (dishId: string, quantity: number) =>
    request<Cart>(`/cart/items/${dishId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),

  removeFromCart: (dishId: string) =>
    request<Cart>(`/cart/items/${dishId}`, { method: 'DELETE' }),

  clearCart: () => request<Cart>('/cart', { method: 'DELETE' }),

  placeOrder: (payload: {
    delivery_address?: string;
    confirmed: boolean;
    double_confirmed: boolean;
  }) =>
    request<{
      status: string;
      message: string;
      requires_confirmation?: boolean;
      requires_double_confirmation?: boolean;
      order?: Order;
    }>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOrders: () => request<Order[]>('/orders'),

  getSettings: () => request<UserSettings>('/settings'),

  updateSettings: (payload: Partial<UserSettings>) =>
    request<UserSettings>('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getChatHistory: () => request<ChatMessage[]>('/chat/history'),

  clearChatHistory: () => request<{ status: string }>('/chat/history', { method: 'DELETE' }),

  sendChat: (message: string) =>
    request<{
      reply: string;
      mode: 'claude' | 'demo';
      model: string;
      action: string;
      asks_clarifying_question: boolean;
      refused_or_alternative: boolean;
      requires_confirmation: boolean;
      requires_double_confirmation: boolean;
      injection_detected: boolean;
      recommendations: Dish[];
      tool_calls: string[];
    }>('/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
};
