// Curated high-resolution food imagery keyed by cuisine for rich cards.
// Falls back cleanly to a subtle CSS pattern if offline.

const CUISINE_IMAGES: Record<string, string> = {
  Biryani: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
  Chinese: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80',
  Desserts: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=800&q=80',
  Healthy: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
  'North Indian': 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
  Seafood: 'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=800&q=80',
  'South Indian': 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=800&q=80',
  'Street Food': 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80',
};

export function getCuisineImage(cuisine?: string): string {
  if (!cuisine) return CUISINE_IMAGES['North Indian'];
  return CUISINE_IMAGES[cuisine] || CUISINE_IMAGES['North Indian'];
}

export function getDishImage(dishName: string, cuisine?: string): string {
  const name = dishName.toLowerCase();
  if (name.includes('biryani')) return CUISINE_IMAGES.Biryani;
  if (name.includes('dosa') || name.includes('idli') || name.includes('vada') || name.includes('upma')) {
    return CUISINE_IMAGES['South Indian'];
  }
  if (name.includes('noodle') || name.includes('fried rice') || name.includes('manchurian')) {
    return CUISINE_IMAGES.Chinese;
  }
  if (name.includes('prawn') || name.includes('fish') || name.includes('crab')) {
    return CUISINE_IMAGES.Seafood;
  }
  if (name.includes('gulab') || name.includes('cake') || name.includes('kulfi') || name.includes('halwa') || name.includes('brownie') || name.includes('ice')) {
    return CUISINE_IMAGES.Desserts;
  }
  if (name.includes('salad') || name.includes('bowl') || name.includes('smoothie')) {
    return CUISINE_IMAGES.Healthy;
  }
  if (name.includes('chaat') || name.includes('samosa') || name.includes('pav') || name.includes('pani puri')) {
    return CUISINE_IMAGES['Street Food'];
  }
  return getCuisineImage(cuisine);
}
