# 002_inventory – From receipt to inventory (Phase 2)

## Title

Turn a delivery receipt photo into structured ingredient inventory.

---

## Problem

Right now Stock2Sale only knows **what a dish is** (recipes + per-dish ingredient amounts).  
It still does **not** know what is actually in the kitchen today.

Restaurant owners typically:

- Receive a paper or PDF **delivery receipt** from their supplier.
- Do not enter these numbers anywhere in a system.
- Have to manually reason about “Do I have too much salami? When does it expire?”

To make useful decisions later (promos, “how many pizzas can I still make?”), Stock2Sale must build an **inventory view** from these receipts.

This story covers **receipt → inventory table**.  
Promos and risk analysis come in the next phase.

---

## Goal

Allow a restaurant owner to:

1. Upload a **photo of a delivery receipt**.
2. Let the AI extract a **structured list of inventory items**:
   - Ingredient id (normalized)
   - Human-readable name
   - Quantity + unit
   - Optional unit price
   - Optional expiry / best-before date
3. Persist this inventory snapshot in Postgres.
4. Show a clear inventory table in the UI, including:
   - Ingredient name
   - Quantity + unit
   - Optional expiry
   - A rough “how many dishes can we make” estimate for any dish that uses this ingredient.

This connects the world of **dishes** (001_recipe) with the world of **stock**.

---

## Persona

**Maria – small pizzeria owner**

- Already taught Stock2Sale her “Salami Pizza” recipe.
- Just received a new delivery from her supplier (with salami, cheese, etc.).
- Wants to snap a photo of the receipt and instantly see her updated stock.

---

## In Scope (Phase 2)

- UX block for **“Upload receipt”** on the same page as 001_recipe.
- Backend endpoint that calls Gemini Vision via Vercel AI SDK.
- Inventory data model and Postgres persistence.
- Simple UI inventory table.
- A calculated **“max dishes”** column, using recipes from 001_recipe where possible.

---

## Out of Scope (Phase 2)

- No promos or price changes yet.
- No Uber / delivery platform integration.
- No multi-store logic.
- No editing of inventory snapshots.

---

## UX Flow

### Step 1 – Upload receipt image

- Below the “Teach me your dish” section, show **“Step 2 – Upload a delivery receipt”**.
- Copy example:  
  > “Upload a photo of your latest delivery receipt. Stock2Sale will read your ingredients and build today’s inventory.”

- UI elements:
  - Drag-and-drop area + “Choose file” button.
  - Accepts JPG / PNG.
  - CTA button: **“Read this receipt”** (or automatically triggers on file select).

### Step 2 – AI processing state

- After selecting a file:
  - Frontend sends `FormData` to `POST /api/parse-receipt` with the image as `file`.
  - Show loading state: “Reading your receipt…” with a spinner.

### Step 3 – Show inventory table

- On success, render an **Inventory** card:

Columns:

- Ingredient
- Quantity
- Expiry (optional)
- Max dishes (optional)

Example rows:

| Ingredient       | Quantity | Expiry        | Max dishes |
|-----------------|----------|---------------|------------|
| salami          | 5000 g   | 2025-12-03    | 83 pizzas  |
| tomato_sauce    | 7000 g   | 2025-12-10    | 100 pizzas |
| mozzarella      | 8000 g   | 2025-12-07    | 88 pizzas  |

Notes:

- “Max dishes” for now can be computed only for **Salami Pizza**, based on the recipe stored in the `dishes` table from 001_recipe:
  - Example: If `salami` has 5000 g in stock and `Salami Pizza` uses 60 g salami per pizza → `floor(5000 / 60) = 83` pizzas.
- If an inventory ingredient is not used in any known dish, show `–` in the “Max dishes” column.

### Step 4 – Reference to previous step

- Add a small line under the table:
  > “We matched your stock to your recipes. Next step: use this to plan promos and avoid waste.”

This sets up the story for the promo/agent phase.

---

## Data Model

### TypeScript types

Extend shared types (e.g. `lib/types.ts`):

```ts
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
```

### Database schema (PostgreSQL)

Add an `inventory_snapshots` table to Postgres:

```sql
CREATE TABLE inventory_snapshots (
  id UUID PRIMARY KEY,
  items JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

Notes:

- For the hack, we don’t need a separate table per ingredient; a JSONB blob is enough.
- We can always extend this later.

---

## Backend API

### Endpoint: `POST /api/parse-receipt`

**Purpose**  
Take a receipt image, call Gemini Vision, generate an `InventorySnapshot`, persist it, and return it.

**Request**

- `Content-Type: multipart/form-data`
- Field `file`: image (JPG/PNG) of the receipt.

**Processing steps**

1. Validate that an image file is present.
2. Call Gemini Vision via AI SDK with a prompt that explains the expected JSON shape (see prompt sketch below).
3. Parse model output into an `InventoryItem[]`:
   - Normalize ingredient ids to `snake_case`.
   - Convert quantities to numeric values.
   - Normalize units to `g`, `kg`, `ml`, `l`, `pcs` where possible.
4. Convert all quantities to **base units** if you want (e.g. `kg` → `g`, `l` → `ml`). For the hack, this can also be done in a later story; basic “100 kg” vs “g” is still fine.
5. Build an `InventorySnapshot` object, generate `id` and `createdAt`.
6. Insert snapshot into `inventory_snapshots` table (serialize `items` as JSONB).
7. Return the snapshot as JSON.

**Expected model output (before persistence)**

```json
{
  "items": [
    {
      "id": "salami",
      "name": "Salami",
      "quantity": 5000,
      "unit": "g",
      "unitPrice": 0.012,
      "expiryDate": "2025-12-03"
    },
    {
      "id": "tomato_sauce",
      "name": "Tomato Sauce",
      "quantity": 7000,
      "unit": "g",
      "expiryDate": "2025-12-10"
    }
  ]
}
```

**Response (after persistence)**

```json
{
  "snapshot": {
    "id": "b8af13ea-9a17-4cd3-9b9b-917aaf8a7e2f",
    "createdAt": "2025-11-29T12:15:00.000Z",
    "items": [
      {
        "id": "salami",
        "name": "Salami",
        "quantity": 5000,
        "unit": "g",
        "unitPrice": 0.012,
        "expiryDate": "2025-12-03"
      },
      {
        "id": "tomato_sauce",
        "name": "Tomato Sauce",
        "quantity": 7000,
        "unit": "g",
        "expiryDate": "2025-12-10"
      }
    ]
  }
}
```

### Endpoint: `GET /api/inventory/latest`

**Purpose**  
Return the most recent `InventorySnapshot` for display in the UI.

**Response**

```json
{
  "snapshot": {
    "id": "b8af13ea-9a17-4cd3-9b9b-917aaf8a7e2f",
    "createdAt": "2025-11-29T12:15:00.000Z",
    "items": [ /* InventoryItem[] as above */ ]
  }
}
```

> Implementation detail: select the snapshot with the greatest `created_at`.

---

## Computing “max dishes” (read-only, no persistence needed)

On the server or in the frontend, you can compute “max dishes” on the fly:

1. Load the latest `InventorySnapshot`.
2. Load all `Dish` records from `dishes` table (story 001).
3. For each inventory item `I`:
   - Find all dishes that use `I.id` in their `ingredients` array.
   - For now, only show the **max count for one key dish** (e.g. Salami Pizza) to keep UI simple:
     - Find the first dish where `dish.name === "Salami Pizza"` and which uses this ingredient.
     - Let `stock = I.quantity` (e.g. 5000 g of salami).
     - Let `perDish = ingredient.amountPerDish` for that dish (e.g. 60 g of salami per pizza).
     - Compute `maxDishes = Math.floor(stock / perDish)`.
4. Provide this value to the UI for the “Max dishes” column.

For ingredients that don’t belong to any known dish yet, “Max dishes” can be `null` / `undefined` and rendered as `–`.

You don’t need to store this in the DB; it can be computed every time the page loads.

---

## Prompt Sketch for Receipt Parsing

Use a Gemini Vision-capable model (e.g. `gemini-2.0-flash` or similar via `google()` provider). The prompt should be roughly:

> You are helping a small restaurant digitize their inventory from a delivery receipt.  
> You will receive an **image of a receipt** that lists food items delivered to the restaurant.  
> 
> Extract a list of items with these fields:
> 
> - `id` – a normalized ingredient identifier in `snake_case`, e.g. `"salami"`, `"tomato_sauce"`, `"mozzarella"`.  
>   - Use simple generic ingredient names.  
>   - Do not include brand names in the id.
> - `name` – a short human-readable name, e.g. `"Salami"`.
> - `quantity` – numeric total amount delivered. Convert to a sensible base unit (e.g. grams or milliliters) where possible.
> - `unit` – one of `"g"`, `"kg"`, `"ml"`, `"l"`, `"pcs"`.  
>   - Prefer `"g"` instead of `"kg"` (convert 5 kg → 5000 g).  
>   - Prefer `"ml"` instead of `"l"` (convert 5 l → 5000 ml).
> - `unitPrice` – optional, numeric price per unit in euros if clearly available.
> - `expiryDate` – optional, ISO 8601 date string `YYYY-MM-DD` if a best-before or expiry date is visible near the item.
> 
> Ignore non-food items and fees (delivery charges, VAT, etc.).  
> 
> Return **only** valid JSON with the following structure, with no extra text:
> 
> ```ts
> {
>   items: {
>     id: string;
>     name: string;
>     quantity: number;
>     unit: "g" | "kg" | "ml" | "l" | "pcs";
>     unitPrice?: number;
>     expiryDate?: string;
>   }[];
> }
> ```

As with the recipe endpoint, treat model output as untrusted and validate types before writing to the DB.

---

## Acceptance Criteria

1. When I open the app, below the recipe section I see **“Step 2 – Upload a delivery receipt”** with a file uploader and button.
2. When I upload a valid receipt image and click **“Read this receipt”**:
   - I see a loading state.
   - After a successful AI call, an inventory table appears showing at least one item.
3. Each inventory row shows:
   - Ingredient name
   - Quantity and unit
   - Optional expiry date (if available in the receipt)
   - Optional “Max dishes” value (for ingredients that are part of a known dish).
4. After processing a receipt:
   - An `inventory_snapshots` row is stored in Postgres with the JSONB `items` payload.
   - On reload, calling `GET /api/inventory/latest` returns the same snapshot and the table renders again without re-calling the AI.
5. Error handling:
   - If the AI call fails or the JSON shape is invalid, the user sees a readable error message and no DB write happens.
6. Technical:
   - Receipt parsing uses a Gemini Vision model via Vercel AI SDK on the server only.
   - The existing Postgres instance from `docker-compose` is reused; no new infra is introduced.
