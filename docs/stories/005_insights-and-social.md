# 005_insights-and-social – Impact card + social captions (Phase 5)

## Title

Show money & waste saved and generate ready‑to‑post promo captions.

---

## Problem

The core flows are working:

- Dishes are understood from natural language recipes.
- Inventory is built from receipt images.
- A stock agent proposes a promo and mock Uber menu patch.

However, for a judge or restaurant owner, the **real value** is:

1. *“How much money and food does this actually save me?”*
2. *“How do I tell my customers about this promo without extra work?”*

Right now, the UI does not:

- Quantify the **impact** of the promo (money saved, food saved).
- Help the owner actually **promote** the promo (social media text).

We want a small, sharp layer on top that:

- Makes the impact tangible in **one hero card** on the Dashboard.
- Generates **ready‑to‑copy social captions** for the promo in one click.

These are low-effort but high-wow features for the hackathon demo.

---

## Goal

Extend the existing system so that:

1. The **Dashboard** shows a prominent card summarizing the current promo’s impact:
   - “This promo can save up to **€X** and **Y kg of food**.”
2. The **Promo** page has a button that generates **social media captions** (e.g. Instagram) for the current promo so the owner can copy them with one click.

This should reuse existing data (dishes, inventory, promo plan) and require no new database tables.

---

## In Scope

- Add an **impact object** to the `/api/plan-promo` response.
- Dashboard hero **“Impact” card** using that impact object.
- New endpoint `/api/social-caption` to generate social captions for the current promo using Gemini.
- UI section on **/promo** to display and copy these captions.

---

## Out of Scope

- Persisting impact history or per-promo analytics.
- Scheduling social posts or connecting directly to Instagram/Facebook APIs.
- Multi-language UI configuration beyond a simple parameter.

---

## Data Model Additions

### Extend PromoPlan with an `impact` field

Update or augment the `PromoPlan` type (e.g. in `lib/types.ts`) to include an `impact` section. If you prefer not to change the existing type, you can also create a parallel type on the API layer; for the hack, extending is fine.

```ts
export type PromoImpact = {
  estimatedExtraDishes: number;       // how many additional dishes we expect to sell
  estimatedFoodSavedKg: number;       // approx kg of food saved across at-risk ingredients
  estimatedProfitImpactEur: number;   // extra profit / avoided loss in EUR
};

export type PromoPlan = {
  title: string;
  discountPercent: number;
  durationDays: number;
  items: PromoPlanItem[];
  explanation: string; // human readable reasoning
  impact?: PromoImpact;               // optional for backwards compatibility
};
```

### Simple impact model (server-side)

You do **not** need to be perfect. A simple, deterministic model is enough for the demo:

- Assume that without promo, the restaurant would sell **20%** of the maximum possible dishes before expiry.
- Assume that with the promo, the restaurant can sell **80%** of the maximum possible dishes before expiry.

For each promo item:

- Let `maxDishes` be the max dishes possible for the key at-risk ingredient and dish.  
  - You can reuse the `maxDishes` computation you already have (salami stock / salami per pizza).
- Let:
  - `extraDishes = maxDishes * (0.8 - 0.2) = maxDishes * 0.6`
- Estimate food saved:
  - Assume that **extra dishes sold** directly translates to **avoided waste** for that ingredient.
  - Convert quantity of that ingredient into kg based on the same percentages, or simply:
    - `estimatedFoodSavedKg = (atRiskIngredientQuantity / 1000) * 0.6`
- Estimate profit impact:
  - Approx ingredient cost per dish:
    - Use `unitPrice` from inventory if available.
    - If not available, fall back to a fixed small assumption, e.g. `1 EUR` per pizza.
  - Approx profit per dish (before discount):
    - `profitPerDish = oldPrice - ingredientCost`
  - Then:
    - `estimatedProfitImpactEur = extraDishes * profitPerDish`

Round all values to reasonable integers or one decimal place (e.g. `Math.round` or `toFixed(1)` and parse back to number).

This does not need to handle multiple ingredients per dish perfectly; use **one primary risky ingredient** (e.g. salami) for the headline number.

---

## Backend Changes

### 1. Extend `/api/plan-promo` to compute `impact`

After you compute the `promoPlan` and before returning the response:

1. Identify the **primary risky ingredient**:
   - For the hack, you can just pick the ingredient from the **first `PromoPlanItem`**, e.g. `items[0].ingredientId`.
2. From the inventory snapshot, find the matching `InventoryItem`:
   - Get `quantity` (in grams/ml/etc.) and `unitPrice` if available.
3. From the involved `Dish`, find the `amountPerDish` for that ingredient and compute `maxDishes`:
   - `maxDishes = Math.floor(totalQuantity / amountPerDish)`
4. Using the model described above, compute:
   - `estimatedExtraDishes`
   - `estimatedFoodSavedKg`
   - `estimatedProfitImpactEur`
5. Attach an `impact` object to `promoPlan`:

```ts
promoPlan.impact = {
  estimatedExtraDishes,
  estimatedFoodSavedKg,
  estimatedProfitImpactEur,
};
```

6. Return `promoPlan` and `uberPatch` as before, now with an extra `impact` section.

No database changes are needed; impact is computed on the fly.

### 2. New endpoint: `POST /api/social-caption`

**Purpose**  
Generate 2–3 social media caption suggestions for the **current promo**, ready to copy.

**Request body**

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
    "explanation": "You have 5,000 g of salami expiring in 3 days...",
    "impact": {
      "estimatedExtraDishes": 50,
      "estimatedFoodSavedKg": 3,
      "estimatedProfitImpactEur": 250
    }
  },
  "language": "en"
}
```

- `language` can be `"en"` or `"de"` for the hack. Default to `"en"` if omitted.

**Response**

```json
{
  "captions": [
    {
      "id": "1",
      "language": "en",
      "channel": "instagram",
      "text": "🔥 Salami Weekend at Maria's Pizzeria! 30% off our Salami Pizza for 3 days. Help us save 3 kg of food and enjoy a crispy slice. Order now on Uber Eats. 🍕"
    },
    {
      "id": "2",
      "language": "en",
      "channel": "instagram",
      "channel": "instagram",
      "text": "We bought too much salami so you get a deal. 😅 30% off Salami Pizza for the next 3 days. That’s up to 50 extra pizzas instead of food waste. Join our Salami Weekend on Uber Eats!"
    }
  ]
}
```

You don’t need to persist the captions; they are generated on demand.

---

## Prompt Sketch for `/api/social-caption`

Use a Gemini text model via the Vercel AI SDK Google provider.

> You are helping a small local restaurant write social media posts for a limited-time promo campaign.  
> You will receive a `promoPlan` object with fields like:
> - title
> - discountPercent
> - durationDays
> - items (with dishName, oldPrice, newPrice)
> - impact (estimatedExtraDishes, estimatedFoodSavedKg, estimatedProfitImpactEur)
>
> Your task:
> - Generate 2 or 3 short, friendly caption suggestions for **Instagram**.  
> - The tone should be casual, warm and clear.  
> - Mention the promo title, discount, dishes and how long the promo runs.  
> - If impact is provided, include a subtle reference like “help us save 3 kg of food” or “that’s up to 50 extra pizzas instead of waste”.
> - Include **one emoji** at most per sentence, and no more than 3 total.
> - Do not use hashtags, and do not mention specific dates (just “today”, “this weekend”, “the next 3 days”, etc.).
>
> Language:
> - Use the `language` field from the request (for example `"en"` or `"de"`).
> - Write captions fully in that language.
>
> You must respond with **only JSON** in this TypeScript shape, with no extra text:
>
> ```ts
> {
>   captions: {
>     id: string;        // simple string id like "1", "2", ...
>     language: string;  // e.g. "en" or "de"
>     channel: "instagram";
>     text: string;
>   }[];
> }
> ```

As always, validate that the JSON has the expected fields and types before returning it from your API.

---

## Frontend Changes

### 1. Dashboard impact card

On the **Dashboard (`/`)**, add a new hero card near the top, under the hero text and above the summary cards.

- Title: “This promo can save you up to…”
- Large numbers, e.g.:
  - `€250` (from `estimatedProfitImpactEur`)
  - `3 kg food` (from `estimatedFoodSavedKg`)

Example layout:

- Big line: `€250` (large font)
- Subline: `and 3 kg of food saved`
- Small caption:  
  > “Based on your current salami stock and our ‘Salami Weekend’ promo.”

Implementation details:

- Fetch:
  - Either call `/api/plan-promo` again when Dashboard loads and use `promoPlan.impact`.
  - Or, if you choose to store the last promo in memory on the client when coming from `/promo`, reuse that; for the hack, a fresh call is acceptable.
- If there is no promo yet (no dishes/inventory/plan), show a placeholder:
  > “Run your first promo to see how much you can save.”  
  > Button: “Create a promo” → `/promo`

### 2. Social caption section on Promo page

On the **Promo page (`/promo`)**, below the Promo plan card and fake Uber preview, add a section:

#### UI

- Title: “Share it with your customers”
- Subtext: “Generate ready‑to‑post social captions for this promo.”
- Controls:
  - Language toggle: simple buttons `EN` / `DE` (or a select).
  - Button: `Generate captions`
- When clicked:
  - Call `POST /api/social-caption` with current `promoPlan` and selected language.
  - Show loading state on the button: “Generating…”

#### Displaying captions

- Show returned captions as cards or list items, e.g.:

  - Each caption in its own small card with:
    - Label: `Instagram caption #1`
    - The text in a `<p>` or `<textarea>` (readonly).
    - A `Copy` button that copies the caption to clipboard and shows a toast: “Copied to clipboard”.

- If no promo yet (e.g. user opened `/promo` before running stock agent):
  - Show a placeholder message: “Run the stock agent first to generate a promo, then you can create captions.”

---

## Acceptance Criteria

1. **Impact in plan-promo response**
   - `/api/plan-promo` now returns a `promoPlan.impact` object with numeric fields:
     - `estimatedExtraDishes`
     - `estimatedFoodSavedKg`
     - `estimatedProfitImpactEur`
   - Values are finite numbers and non-negative.
   - If for some reason impact cannot be computed, `impact` may be omitted and the frontend handles this gracefully.

2. **Dashboard impact card**
   - When a promo can be computed, the Dashboard shows a card summarizing:
     - `€X` (profit impact)
     - `Y kg` food saved
   - Card includes short supporting text referencing the current promo.
   - If no promo is available, a neutral placeholder is shown with a CTA to `/promo`.

3. **Social caption endpoint**
   - `POST /api/social-caption` accepts the current `promoPlan` and an optional `language` field.
   - It returns a JSON with at least 2 caption suggestions.
   - Captions are in the requested language, mention the promo, and are short and readable.

4. **Social captions UI**
   - On `/promo`, there is a “Share it with your customers” section.
   - A language selector and “Generate captions” button trigger the API call.
   - Returned captions are displayed in a list/cards with visible text and individual “Copy” buttons.
   - Copying a caption shows a non-blocking confirmation (e.g. toast or inline message).

5. **Demo story**
   - In the hackathon demo, you can go to the Dashboard and say:
     - “This promo can save you up to €X and Y kg of food.”
   - Then go to Promo and say:
     - “And with one click, we generate the text you can post on Instagram to actually sell it.”
