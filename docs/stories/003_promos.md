# 003_promos – Stock agent for promos & menu updates (Phase 3)

## Title

Use recipes + inventory to create an AI-generated promo plan and mock Uber Eats menu update.

---

## Problem

So far, Stock2Sale can:

- Understand **what a dish is** (001_recipe – recipes with per-dish ingredient amounts).
- Understand **what is in the kitchen today** (002_inventory – inventory snapshots from receipts).

What’s missing is the **decision layer**:

- Which ingredients are at risk of expiring?
- Which dishes should we push to avoid waste?
- What promo (discount, duration) should we run?
- How would this look as a menu update on a delivery platform like Uber Eats?

Restaurant owners cannot easily answer these questions while running their business.  
We want an AI agent to connect recipes and stock and make **actionable suggestions**.

---

## Goal

Given:

- The latest `InventorySnapshot` (from Phase 2).
- All `Dish` records including per-dish ingredient amounts (from Phase 1).

Build an AI-powered “stock agent” that:

1. Identifies **overstocked / risky ingredients** (e.g. too much salami close to expiry).
2. Proposes a **promo plan**:
   - Promo title
   - Discount percentage
   - Duration
   - Which dishes to include and what new prices to set.
3. Generates a **mock Uber Eats menu update** (`UberMenuPatch` JSON) using that plan.
4. Explains the decision in **plain language** that a restaurant owner can understand.

The result is displayed on the same page as previous steps as **Step 3 – Let AI plan a promo**.

---

## Persona

**Maria – small pizzeria owner**

- Already taught Stock2Sale her “Salami Pizza” recipe.
- Already uploaded a receipt, so the system knows she has a lot of salami in stock.
- Wants the system to tell her: “What promo should I run so I don’t throw away food?”

---

## In Scope (Phase 3)

- A **“Run stock agent”** button on the UI.
- Backend endpoint `/api/plan-promo` that:
  - Reads latest inventory.
  - Reads dishes.
  - Uses AI to compute a promo plan + mock Uber menu patch.
- Promo visualization in the UI:
  - Promo card with core details.
  - Fake Uber-style menu preview.
  - JSON preview of the menu patch.
  - Explanation bubble.

---

## Out of Scope (Phase 3)

- Real calls to Uber Eats API (we simulate them for now).
- Scheduling or auto-running promos over time.
- Handling multiple promo campaigns at once.
- Auth / multi-tenant setup.

---

## UX Flow

### Step 3 – Let AI plan a promo

This section appears **below** the inventory table from 002.

#### 1. Initial state

- Title: **“Step 3 – Let the stock agent plan a promo”**
- Short copy:

  > “Based on your recipes and current stock, Stock2Sale can find risky ingredients and design a promo to sell them before they expire.”

- Show a primary button:

  - **Button label:** `Run stock agent`

#### 2. Running state

- When the user clicks **Run stock agent**:
  - Call `POST /api/plan-promo`.
  - Disable the button and show a loading label, e.g. “Analyzing stock…”.
  - Optional small text: “Checking recipes, inventory and generating a promo plan…”

#### 3. Success state – Promo card

After the endpoint responds, show a **Promo card** with:

- **Promo title**, e.g. `Salami Weekend`.
- **Discount**, e.g. `30% off`.
- **Duration**, e.g. `3 days`.
- **Dishes affected** (list with old and new price), e.g.:

  - `Salami Pizza: €10.90 → €7.50`
  - `Salami Deluxe: €12.90 → €8.90`

Visual requirements:

- Card should clearly look like a “highlight” (similar style to the dish card in 001 but distinct color).
- Show prices with a strikethrough on the old price if easy to implement.

#### 4. Success state – Fake Uber menu preview

Next to (or below) the Promo card, show a **fake Uber-style menu preview**:

- Looks like a mobile screen or card for “Uber Eats store”.
- Elements:
  - Restaurant name (e.g. “Maria’s Pizzeria”).
  - Promo banner: `Salami Weekend – 30% off Salami Pizzas`.
  - List of 2–3 dishes, with the promo dishes clearly highlighted and showing the discounted prices.

This is purely frontend / mock; no real integration needed yet.

#### 5. Success state – Explanation bubble

Under the promo card, show a chat-like bubble with the AI explanation, for example:

> “You have 5,000 g of salami expiring in 3 days. A Salami Pizza uses 60 g of salami per pizza, so you can make around 83 pizzas with your current stock. To reduce the risk of waste, I created a 3-day 30% discount on all salami pizzas.”

This explanation text is part of the API response.

#### 6. Success state – JSON patch preview + “Send to Uber (sandbox)”

Under the fake menu preview, show a collapsible panel labeled:

- **“What we would send to Uber Eats”**

Inside the panel, show a formatted JSON block (`UberMenuPatch`) and a small button:

- Button label: `Send to Uber (sandbox)`

For Phase 3:

- Clicking the button does **not** call any real external API.
- It simply shows a confirmation toast or inline label:

  > “✅ Promo sent (simulated). In production this JSON would be sent to Uber Eats Marketplace API.”

---

## Data Model

### Types

Extend shared types (e.g. `lib/types.ts`):

```ts
export type PromoPlanItem = {
  ingredientId: string; // e.g. "salami"
  dishId: string; // id from Dish
  dishName: string;
  oldPrice: number;
  newPrice: number;
};

export type PromoPlan = {
  title: string; // e.g. "Salami Weekend"
  discountPercent: number; // e.g. 30
  durationDays: number; // e.g. 3
  items: PromoPlanItem[];
  explanation: string; // human readable reasoning
};

export type UberMenuPatchChange = {
  item_id: string; // e.g. "salami_pizza"
  menu_item_name: string;
  old_price: number;
  new_price: number;
  promo_tag: string; // short label shown on the platform
};

export type UberMenuPatch = {
  platform: 'uber_eats';
  store_id: string; // for hack, use a fixed demo id
  changes: UberMenuPatchChange[];
};
```

We do **not** need to persist `PromoPlan` or `UberMenuPatch` in the database for this phase; they can be computed on demand.

---

## Backend API

### Endpoint: `POST /api/plan-promo`

**Purpose**  
Use recipes and inventory to generate a promo plan and a mock Uber menu patch.

**Inputs**

- No request body is strictly required for this phase. The endpoint can:
  - Query Postgres for:
    - All dishes from `dishes` table.
    - The latest inventory snapshot from `inventory_snapshots`.
- Optionally, you can allow a body like `{ snapshotId?: string }` to target a specific snapshot, but this is not necessary for the hack.

**Processing steps (server-side, before calling AI)**

1. Load **all dishes** from the `dishes` table.
2. Load the **latest inventory snapshot**.
3. Compute for each ingredient in the snapshot:
   - `totalQuantity` (already present).
   - If that ingredient appears in any dish, get `amountPerDish` from the recipe.
   - Compute `maxDishesForIngredientAndDish = floor(totalQuantity / amountPerDish)`.
4. Optionally compute a simple **risk score** (non-AI):

   - If `expiryDate` exists:
     - `daysUntilExpiry = (expiryDate - today)`.
     - Mark as `CRITICAL` if `daysUntilExpiry <= 3` and `maxDishesForIngredientAndDish` is high.
   - Otherwise, mark ingredients as `OK` or `NEEDS_ATTENTION` if quantity is very large.

5. Construct a **compact, structured context** object that contains:
   - Dishes (id, name, base price, ingredients with `amountPerDish`).
   - Inventory items (id, name, quantity, unit, expiryDate, derived `maxDishes`).
   - Risk flags per ingredient.

This structured context is then passed to an AI model to decide on the final promo details.

**AI call**

6. Call a Gemini text model via AI SDK (e.g. `gemini-3.5-pro`) with a prompt (see below) and the structured context.
7. Ask the model to return **JSON only** with two fields:

   ```ts
   {
     promoPlan: PromoPlan;
     uberPatch: UberMenuPatch;
   }
   ```

8. Validate the returned JSON on the server (types, numbers, ranges).

**Response**

```json
{
  "promoPlan": {
    "title": "Salami Weekend",
    "discountPercent": 30,
    "durationDays": 3,
    "items": [
      {
        "ingredientId": "salami",
        "dishId": "salami_pizza",
        "dishName": "Salami Pizza",
        "oldPrice": 10.9,
        "newPrice": 7.5
      }
    ],
    "explanation": "You have 5,000 g of salami expiring in 3 days..."
  },
  "uberPatch": {
    "platform": "uber_eats",
    "store_id": "demo_store_123",
    "changes": [
      {
        "item_id": "salami_pizza",
        "menu_item_name": "Salami Pizza",
        "old_price": 10.9,
        "new_price": 7.5,
        "promo_tag": "Salami Weekend -30%"
      }
    ]
  }
}
```

No DB write is required for this phase, unless you want to log agent runs.

---

## Prompt Sketch for `/api/plan-promo`

This is a sketch; the implementation can refine for tokens and formatting.

> You are an assistant helping a small restaurant reduce food waste and increase revenue.  
> You receive:
> - A list of dishes with their base price and ingredients (including the amount of each ingredient used per dish).
> - A list of inventory items with quantities and optional expiry dates.  
> - For each ingredient, we may also provide a precalculated `maxDishes` value (how many dishes we can make with current stock).
> 
> Your job:
> 1. Identify ingredients that are at **high risk of waste**.  
>    - Consider ingredients with a lot of stock and an expiry date in the next few days as high risk.
> 2. For those risky ingredients, pick one or two dishes that use them and design a simple promo campaign:
>    - A short title, e.g. `"Salami Weekend"`.
>    - A discount percentage (e.g. 20–40%).  
>    - A duration in whole days (e.g. 2–5 days).
>    - For each selected dish: a new discounted price in euros.
>      - New price must be lower than the original price.
> 3. Construct a mock Uber Eats menu patch with the new prices:
>    - Use `platform: "uber_eats"`.
>    - Use `store_id: "demo_store_123"`.
>    - For `item_id`, you can use the dish id.
>    - For `promo_tag`, use a short label based on the title and discount (e.g. `"Salami Weekend -30%"`).
> 4. Explain your reasoning in **one short paragraph** that a restaurant owner can understand.
> 
> Constraints:
> - Do not change prices for dishes that are not part of the promo.
> - Prefer **one focused campaign** instead of many small ones.
> - If there is no obvious risk, you can respond with a very small or no discount, but still propose a campaign that highlights a key dish.
> 
> You must respond with **only JSON** in this TypeScript shape, with no extra text:
> 
> ```ts
> {
>   promoPlan: {
>     title: string;
>     discountPercent: number;
>     durationDays: number;
>     items: {
>       ingredientId: string;
>       dishId: string;
>       dishName: string;
>       oldPrice: number;
>       newPrice: number;
>     }[];
>     explanation: string;
>   };
>   uberPatch: {
>     platform: "uber_eats";
>     store_id: string;
>     changes: {
>       item_id: string;
>       menu_item_name: string;
>       old_price: number;
>       new_price: number;
>       promo_tag: string;
>     }[];
>   };
> }
> ```
> 
> Do not include comments or any other fields.

---

## Acceptance Criteria

1. The **“Step 3 – Let the stock agent plan a promo”** section is visible under the inventory table, with a `Run stock agent` button.
2. When I click `Run stock agent`:
   - I see a clear loading state.
   - After success, I see:
     - A Promo card with title, discount, duration, and at least one dish line item with old and new price.
     - A fake Uber-style menu preview showing the promo visually.
     - An explanation bubble in simple language.
     - A JSON preview panel labeled “What we would send to Uber Eats” with a valid-looking patch.
3. Clicking `Send to Uber (sandbox)`:
   - Shows a success toast or message.
   - Does **not** throw errors in the console.
4. Technical:
   - `/api/plan-promo` reads dishes and latest inventory from Postgres (no hard-coded recipes/inventory in code).
   - Promo and patch are computed via a Gemini text model through the Vercel AI SDK on the server only.
   - The response matches the `PromoPlan` and `UberMenuPatch` TypeScript types.
