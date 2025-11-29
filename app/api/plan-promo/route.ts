import { google } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';
import { pool } from '@/lib/db';
import { Dish, InventoryItem, InventorySnapshot, PromoImpact } from '@/lib/types';

const promoPlanItemSchema = z.object({
  ingredientId: z.string(),
  dishId: z.string(),
  dishName: z.string(),
  oldPrice: z.number(),
  newPrice: z.number(),
});

const promoPlanSchema = z.object({
  title: z.string(),
  discountPercent: z.number(),
  durationDays: z.number(),
  items: z.array(promoPlanItemSchema),
  explanation: z.string(),
});

const uberMenuPatchChangeSchema = z.object({
  item_id: z.string(),
  menu_item_name: z.string(),
  old_price: z.number(),
  new_price: z.number(),
  promo_tag: z.string(),
});

const uberMenuPatchSchema = z.object({
  platform: z.literal('uber_eats'),
  store_id: z.string(),
  changes: z.array(uberMenuPatchChangeSchema),
});

const responseSchema = z.object({
  promoPlan: promoPlanSchema,
  uberPatch: uberMenuPatchSchema,
});

export async function POST() {
  try {
    // 1. Load all dishes
    const dishesResult = await pool.query('SELECT * FROM dishes ORDER BY created_at DESC');
    const dishes: Dish[] = dishesResult.rows.map(row => ({
      id: row.id,
      name: row.name,
      basePrice: parseFloat(row.base_price),
      currency: row.currency,
      ingredients: row.ingredients,
      createdAt: row.created_at
    }));

    if (dishes.length === 0) {
      return new Response('No dishes found. Please add dishes first.', { status: 400 });
    }

    // 2. Load latest inventory snapshot
    const inventoryQuery = `
      SELECT id, items, created_at as "createdAt"
      FROM inventory_snapshots
      ORDER BY created_at DESC
      LIMIT 1
    `;
    const inventoryResult = await pool.query(inventoryQuery);
    
    if (inventoryResult.rows.length === 0) {
      return new Response('No inventory found. Please upload a receipt first.', { status: 400 });
    }

    const snapshot: InventorySnapshot = inventoryResult.rows[0];

    // 3. Compute context with risk scores and max dishes
    const today = new Date();
    const inventoryContext = snapshot.items.map((item: InventoryItem) => {
      // Find dishes that use this ingredient
      const matchingDishes = dishes.filter(d => 
        d.ingredients.some(i => i.id === item.id)
      );

      const dishUsage = matchingDishes.map(dish => {
        const ingredient = dish.ingredients.find(i => i.id === item.id);
        if (!ingredient) return null;

        // Handle unit conversion
        let quantityInBaseUnit = item.quantity;
        if (item.unit === 'kg' && ingredient.unit === 'g') {
          quantityInBaseUnit = item.quantity * 1000;
        } else if (item.unit === 'l' && ingredient.unit === 'ml') {
          quantityInBaseUnit = item.quantity * 1000;
        }

        const maxDishes = ingredient.amountPerDish > 0 
          ? Math.floor(quantityInBaseUnit / ingredient.amountPerDish)
          : 0;

        return {
          dishId: dish.id,
          dishName: dish.name,
          amountPerDish: ingredient.amountPerDish,
          unit: ingredient.unit,
          maxDishes,
        };
      }).filter(Boolean);

      // Calculate risk based on expiration only
      let riskLevel: 'OK' | 'NEEDS_ATTENTION' | 'CRITICAL' = 'OK';
      let daysUntilExpiry: number | null = null;

      if (item.expiryDate) {
        const expiry = new Date(item.expiryDate);
        daysUntilExpiry = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        
        if (daysUntilExpiry <= 3) {
          riskLevel = 'CRITICAL';
        } else if (daysUntilExpiry <= 7) {
          riskLevel = 'NEEDS_ATTENTION';
        }
      }

      return {
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        expiryDate: item.expiryDate || null,
        daysUntilExpiry,
        riskLevel,
        dishUsage,
      };
    });

    // 4. Build compact context for AI
    const dishesContext = dishes.map(d => ({
      id: d.id,
      name: d.name,
      basePrice: d.basePrice,
      ingredients: d.ingredients.map(i => ({
        id: i.id,
        amountPerDish: i.amountPerDish,
        unit: i.unit,
      })),
    }));

    // 5. Call AI
    const result = await generateObject({
      model: google('gemini-3-pro-preview'),
      schema: responseSchema,
      prompt: `You are an assistant helping a small restaurant reduce food waste by promoting dishes with expiring ingredients.

You receive:
- A list of dishes with their base price and ingredients (including the amount of each ingredient used per dish).
- A list of inventory items with quantities, expiry dates, and risk levels based on expiration.
- For each ingredient, we provide which dishes use it and the maxDishes value (how many dishes can be made with current stock).

DISHES:
${JSON.stringify(dishesContext, null, 2)}

INVENTORY:
${JSON.stringify(inventoryContext, null, 2)}

Your job:
1. Focus ONLY on ingredients that are EXPIRING SOON:
   - CRITICAL = expiring in 3 days or less (highest priority, must address)
   - NEEDS_ATTENTION = expiring in 4-7 days (secondary priority)
   - Ignore ingredients without expiry dates or with OK status

2. For expiring ingredients, pick dishes that use them and design a promo campaign:
   - A short catchy title referencing the expiring ingredient, e.g. "Salami Flash Sale"
   - A discount percentage (typically 25-40% - more aggressive for CRITICAL items)
   - Duration should match urgency: 1-2 days for CRITICAL, 3-5 days for NEEDS_ATTENTION
   - For each selected dish: calculate new discounted price (must be lower than original)

3. Construct a mock Uber Eats menu patch with the new prices:
   - Use platform: "uber_eats"
   - Use store_id: "demo_store_123"
   - For item_id, use the dish id
   - For promo_tag, use a short label based on title and discount, e.g. "Fresh Salami -35%"

4. Write an explanation in ONE short paragraph that a restaurant owner can understand.
   Focus on: which ingredient is expiring, when it expires, how many dishes can be made before it goes bad.

Constraints:
- Only create promos for dishes with EXPIRING ingredients.
- Do not change prices for dishes without expiring ingredients.
- Prefer ONE focused campaign targeting the most urgent expiring ingredient.
- If no ingredients are expiring, respond with an empty items array and explain that everything is fresh.

Respond with valid JSON only.`,
    });

    const { promoPlan, uberPatch } = result.object;

    // 6. Compute impact for the promo
    let impact: PromoImpact | undefined;
    if (promoPlan.items.length > 0) {
      const primaryItem = promoPlan.items[0];
      const primaryIngredientId = primaryItem.ingredientId;
      
      // Find inventory item
      const inventoryItem = snapshot.items.find((i: InventoryItem) => i.id === primaryIngredientId);
      
      // Find dish and its ingredient usage
      const dish = dishes.find(d => d.id === primaryItem.dishId);
      const dishIngredient = dish?.ingredients.find(i => i.id === primaryIngredientId);
      
      if (inventoryItem && dish && dishIngredient) {
        // Convert inventory quantity to base unit (grams/ml)
        let quantityInBaseUnit = inventoryItem.quantity;
        if (inventoryItem.unit === 'kg') {
          quantityInBaseUnit = inventoryItem.quantity * 1000;
        } else if (inventoryItem.unit === 'l') {
          quantityInBaseUnit = inventoryItem.quantity * 1000;
        }
        
        // Calculate max dishes possible
        const maxDishes = dishIngredient.amountPerDish > 0 
          ? Math.floor(quantityInBaseUnit / dishIngredient.amountPerDish)
          : 0;
        
        // Without promo: sell 20%, with promo: sell 80% => extra 60%
        const estimatedExtraDishes = Math.round(maxDishes * 0.6);
        
        // Food saved: 60% of the at-risk ingredient quantity in kg
        const estimatedFoodSavedKg = Math.round((quantityInBaseUnit / 1000) * 0.6 * 10) / 10;
        
        // Profit impact: extra dishes * profit per dish
        // Profit per dish = oldPrice - ingredient cost (fall back to 1 EUR if no unitPrice)
        const ingredientCostPerDish = inventoryItem.unitPrice 
          ? (inventoryItem.unitPrice * dishIngredient.amountPerDish / 1000) 
          : 1;
        const profitPerDish = primaryItem.oldPrice - ingredientCostPerDish;
        const estimatedProfitImpactEur = Math.round(estimatedExtraDishes * profitPerDish);
        
        impact = {
          estimatedExtraDishes,
          estimatedFoodSavedKg,
          estimatedProfitImpactEur: Math.max(0, estimatedProfitImpactEur),
        };
      }
    }

    // 7. Save promo to database (replace any existing suggested promo)
    if (promoPlan.items.length > 0) {
      // Delete any existing suggested promos
      await pool.query(`DELETE FROM promos WHERE status = 'suggested'`);
      
      // Insert new promo
      await pool.query(
        `INSERT INTO promos (title, discount_percent, duration_days, items, explanation, status)
         VALUES ($1, $2, $3, $4, $5, 'suggested')`,
        [promoPlan.title, promoPlan.discountPercent, promoPlan.durationDays, JSON.stringify(promoPlan.items), promoPlan.explanation]
      );
    }

    return Response.json({ promoPlan: { ...promoPlan, impact }, uberPatch });

  } catch (error) {
    console.error('Error planning promo:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}

