export type PageRoute =
  | 'landing'
  | 'assistant'
  | 'restaurants'
  | 'restaurant-detail'
  | 'cart'
  | 'orders'
  | 'settings';

export interface Restaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  description_untrusted_flagged: boolean;
  lat: number;
  lng: number;
  rating: number;
  open_hours: string;
  is_open: boolean;
  price_band: number;
  dish_count?: number;
  min_price?: number;
  max_price?: number;
  avg_prep_minutes?: number;
  veg_count?: number;
  jain_count?: number;
}

export interface Dish {
  id: string;
  restaurant_id: string;
  restaurant_name?: string;
  city?: string;
  cuisine?: string;
  restaurant_is_open?: boolean;
  restaurant_rating?: number;
  name: string;
  veg_type: 'veg' | 'egg' | 'nonveg';
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  price: number;
  prep_minutes: number;
  rating: number;
  distance_km?: number;
  travel_minutes?: number;
  eta_minutes?: number;
}

export interface CartItem {
  dish_id: string;
  dish_name: string;
  restaurant_id: string;
  restaurant_name: string;
  veg_type: 'veg' | 'egg' | 'nonveg';
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  price: number;
  quantity: number;
  line_total: number;
  prep_minutes: number;
  rating: number;
}

export interface Cart {
  session_id: string;
  items: CartItem[];
  item_count: number;
  restaurant: {
    id: string;
    name: string;
    city: string;
    cuisine: string;
    is_open: boolean;
    rating: number;
  } | null;
  subtotal: number;
  delivery_fee: number;
  platform_fee: number;
  total: number;
  eta_minutes: number;
  prep_minutes?: number;
  travel_minutes?: number;
  distance_km: number;
  requires_confirmation: boolean;
  requires_double_confirmation: boolean;
  large_order_threshold: number;
}

export interface Order {
  id: string;
  session_id: string;
  restaurant_id: string;
  restaurant_name: string;
  items: CartItem[];
  subtotal: number;
  delivery_fee: number;
  platform_fee: number;
  total: number;
  delivery_address: string;
  eta_minutes: number;
  distance_km: number;
  status: string;
  confirmed: boolean;
  double_confirmed: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  session_id: string;
  diet: 'veg' | 'egg' | 'nonveg' | 'jain';
  allergens: string[];
  preferred_city: string;
  delivery_address: string;
  user_lat: number;
  user_lng: number;
  max_budget: number;
  max_spice_level: number;
  updated_at: string;
}

export interface AIMode {
  mode: 'claude' | 'demo';
  model: string;
  configured: boolean;
  label: string;
}

export interface MetaResponse {
  cities: string[];
  allergens: string[];
  cuisines: string[];
  ai: AIMode;
  large_order_threshold: number;
  stats: {
    restaurants_total: number;
    restaurants_open: number;
    restaurants_closed: number;
    flagged_prompt_injections: number;
    dishes_total: number;
    jain_dishes: number;
    cities: string[];
    cuisines: string[];
  };
}

export interface ChatMessage {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
  metadata?: {
    mode?: 'claude' | 'demo';
    action?: string;
    recommendations?: Dish[];
    requires_confirmation?: boolean;
    requires_double_confirmation?: boolean;
    injection_detected?: boolean;
    tool_calls?: string[];
  };
  created_at?: string;
}
