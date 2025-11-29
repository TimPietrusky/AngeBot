export type DishIngredient = {
  id: string; // normalized id, e.g. "tomato_sauce", "mozzarella", "salami"
  amountPerDish: number; // e.g. 60
  unit: "g" | "ml" | "pcs" | "tbsp" | "tsp";
};

export type Dish = {
  id: string; // uuid
  name: string;
  basePrice: number; // in euros, e.g. 10.9
  currency: 'EUR';
  ingredients: DishIngredient[];
  createdAt: string; // ISO
};

export type InventoryItem = {
  id: string; // normalized ingredient id, e.g. "salami"
  name: string; // human readable, e.g. "Salami"
  quantity: number; // total quantity received
  unit: 'g' | 'kg' | 'ml' | 'l' | 'pcs';
  unitPrice?: number; // optional, in EUR per unit
  expiryDate?: string; // ISO, optional
};

export type InventorySnapshot = {
  id: string; // uuid
  createdAt: string; // ISO
  items: InventoryItem[];
};

export type PromoPlanItem = {
  ingredientId: string;
  dishId: string;
  dishName: string;
  oldPrice: number;
  newPrice: number;
};

export type PromoImpact = {
  estimatedExtraDishes: number;
  estimatedFoodSavedKg: number;
  estimatedProfitImpactEur: number;
};

export type PromoPlan = {
  title: string;
  discountPercent: number;
  durationDays: number;
  items: PromoPlanItem[];
  explanation: string;
  impact?: PromoImpact;
};

export type PromoStatus = 'suggested' | 'active' | 'expired' | 'cancelled';

export type StoredPromo = PromoPlan & {
  id: string;
  status: PromoStatus;
  createdAt: string;
  activatedAt?: string;
};

export type UberMenuPatchChange = {
  item_id: string;
  menu_item_name: string;
  old_price: number;
  new_price: number;
  promo_tag: string;
};

export type UberMenuPatch = {
  platform: 'uber_eats';
  store_id: string;
  changes: UberMenuPatchChange[];
};