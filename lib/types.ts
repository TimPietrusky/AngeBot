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