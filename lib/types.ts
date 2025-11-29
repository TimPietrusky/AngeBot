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
