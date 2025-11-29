# 001_recipe – Teach me your dish (Phase 1)

## Title

Teach the AI what a dish is so it can link menu items to ingredients later.

---

## Problem

Today, the system does not know what a dish like **“Salami Pizza”** actually consists of.  
Without knowing which **ingredients (and how much of them)** belong to which **menu item**, the AI cannot:

- Decide which dishes to promote when a certain ingredient is overstocked.
- Estimate how long current stock will last based on typical portions per dish.
- Generate realistic menu and pricing updates for delivery platforms.

We need a simple way for a non-technical restaurant owner to **describe a dish once**, and for the system to store a structured representation of that dish – including **per-dish ingredient amounts** – for later use.

This is the first step of the lifecycle:

> **Dish definition → Inventory → Promo & menu updates**

---

## Goal

Allow a restaurant owner to define a dish (e.g. “Salami Pizza”) in natural language and have the AI:

1. Extract a **normalized dish record** with:
   - Name
   - Base price
   - List of ingredients with **approximate per-dish amounts**
2. Persist this record in the database.
3. Show a confirmation card so the owner can **see and trust** what the AI understood.

This becomes the **menu and recipe source of truth** that later phases (receipt parsing, promo planning) will use.

---

## Persona

**Maria – small pizzeria owner**

- Non-technical, works mostly on her phone or laptop.
- Knows her menu and recipes well but does not want to manually model them in a technical tool.
- Wants to be able to “tell the system about my Salami Pizza once” and rely on it from then on.

---

## In Scope (Phase 1)

- Single-page UX block for **“Teach me your dish”**.
- Backend endpoint that calls Gemini via the Vercel AI SDK.
- Normalized dish structure (TypeScript types) including per-dish ingredient amounts.
- Database persistence of dishes using **PostgreSQL**.
- Simple list of saved dishes for debugging / verification.

---

## Out of Scope (Phase 1)

- No real delivery platform integration.
- No inventory or receipt parsing yet.
- No multiple restaurants / multi-tenant logic.
- No authentication (we can assume a single demo restaurant for now).
- No editing of dishes (if needed, we can delete rows directly from DB during the hack).

---

## UX Flow

### Step 1 – Landing on the page

- On the main page, the user sees a **“Teach me your dish”** section at the top.
- Copy example:
  > “Step 1 – Teach Stock2Sale what’s on your menu. Describe one dish and let AI understand the recipe.”

### Step 2 – Enter dish information

- There is a small form with:
  - **Dish name** (single-line input, required).  
    Example: `Salami Pizza`
  - **Dish description / recipe** (multi-line textarea, required).  
    Example:
    > “Thin, crispy 30 cm pizza with tomato sauce, mozzarella and spicy salami.  
    > Per pizza we use around 230 g pizza dough, 70 g tomato sauce, 90 g grated mozzarella and 60 g sliced salami. Regular price is €10.90.”
- CTA button: **“Understand this dish”**.

### Step 3 – AI processing state

- On submit:
  - Frontend calls `POST /api/parse-recipe` with `{ name, description }`.
  - Button is disabled and shows a loading state, e.g. “Understanding…”.
  - Optional: small spinner or “Talking to AI…” label.

### Step 4 – Show structured dish card

- On success, the user sees a **Dish card** under the form that shows what the AI extracted:
  - Dish name
  - Base price (number + currency symbol)
  - Ingredients list (badges/pills) including per-dish amounts
- Example card:

  - **Salami Pizza**
  - Base price: **€10.90**
  - Ingredients per pizza:
    - `dough – 230 g`
    - `tomato_sauce – 70 g`
    - `mozzarella – 90 g`
    - `salami – 60 g`

- Add a small note:
  > “We’ll use this dish for future inventory and promo decisions.”

### Step 5 – Show saved dishes list

- Under the current dish card, show a simple **“Your dishes”** list/table sourced from the database:
  - Columns: Name, Base price, Number of ingredients.
  - This is mostly for debugging and for the hack demo to prove persistence.
- When the user refreshes the page, previously created dishes appear in this list.

---

## Data Model

### TypeScript types

Create shared types (e.g. `lib/types.ts`):

```ts
export type DishIngredient = {
  id: string; // normalized id, e.g. "tomato_sauce", "mozzarella", "salami"
  amountPerDish: number; // e.g. 60
  unit: "g" | "ml" | "pcs" | "tbsp" | "tsp";
};

export type Dish = {
  id: string; // uuid
  name: string;
  basePrice: number; // in euros, e.g. 10.9
  currency: "EUR";
  ingredients: DishIngredient[];
  createdAt: string; // ISO
};
```

### Database schema (PostgreSQL)

Use PostgreSQL as the primary DB (fits well with Mastra later).  
For Phase 1, a minimal schema is enough:

```sql
CREATE TABLE dishes (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  base_price NUMERIC(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EUR',
  ingredients JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

Notes:

- `ingredients` is stored as JSONB with the exact `DishIngredient[]` structure.
- `base_price` is stored in euros; no multi-currency support needed now.

---

## DB Setup (Postgres via docker-compose)

For this phase we standardize on a **local Postgres** instance started with docker-compose. This will later also be reused by Mastra (chat history) and other entities (inventory, agent runs).

### `docker-compose.yml`

Create a `docker-compose.yml` in the project root:

```yaml
version: "3.9"

services:
  db:
    image: postgres:16
    container_name: stock2sale-db
    restart: unless-stopped
    environment:
      POSTGRES_USER: stock2sale
      POSTGRES_PASSWORD: stock2sale
      POSTGRES_DB: stock2sale
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
```

### Environment variable

In `.env.local` (or `.env` for local dev), define the database URL used by the app:

```env
DATABASE_URL=postgres://stock2sale:stock2sale@localhost:5432/stock2sale
```

### How to run

- Start Postgres:

```bash
docker-compose up -d db
```

- Verify it is running (optional, using `psql` or a GUI).
- The application code (e.g. using Prisma, Drizzle, or `pg`) should read `process.env.DATABASE_URL` and connect to this database.

> For the user story implementation it is enough that:
>
> - `docker-compose up -d db` starts a working Postgres.
> - The `dishes` table is created using the schema above.
> - All dish reads/writes use this database.

---

## Backend API

### Endpoint: `POST /api/parse-recipe`

**Purpose**  
Convert a dish’s natural language description into structured data (including per-dish ingredient amounts) and persist it.

**Request body**

```json
{
  "name": "Salami Pizza",
  "description": "Thin, crispy 30 cm pizza with tomato sauce, mozzarella and spicy salami. Per pizza we use around 230 g pizza dough, 70 g tomato sauce, 90 g grated mozzarella and 60 g sliced salami. Regular price is €10.90."
}
```

**Processing steps**

1. Validate the request (name and description must be non-empty strings).
2. Call Gemini via AI SDK with the prompt defined below.
3. Parse the model response as JSON into a partial `Dish` object (without `id`, `createdAt`).
4. Generate a UUID for `id` and set `createdAt` to `now()`.
5. Insert the dish into the `dishes` table in Postgres using `DATABASE_URL` (serializing `ingredients` to JSONB).
6. Return the inserted dish as JSON.

**Expected model output (before persistence)**

```json
{
  "name": "Salami Pizza",
  "basePrice": 10.9,
  "currency": "EUR",
  "ingredients": [
    { "id": "dough", "amountPerDish": 230, "unit": "g" },
    { "id": "tomato_sauce", "amountPerDish": 70, "unit": "g" },
    { "id": "mozzarella", "amountPerDish": 90, "unit": "g" },
    { "id": "salami", "amountPerDish": 60, "unit": "g" }
  ]
}
```

**Response (after persistence)**

```json
{
  "dish": {
    "id": "c0fb12d8-3609-4dfc-a5ea-3bf368f187ea",
    "name": "Salami Pizza",
    "basePrice": 10.9,
    "currency": "EUR",
    "ingredients": [
      { "id": "dough", "amountPerDish": 230, "unit": "g" },
      { "id": "tomato_sauce", "amountPerDish": 70, "unit": "g" },
      { "id": "mozzarella", "amountPerDish": 90, "unit": "g" },
      { "id": "salami", "amountPerDish": 60, "unit": "g" }
    ],
    "createdAt": "2025-11-29T11:00:00.000Z"
  }
}
```

### Endpoint: `GET /api/dishes`

**Purpose**  
Return all stored dishes for display in the “Your dishes” list.

**Response**

```json
{
  "dishes": [
    {
      "id": "...",
      "name": "Salami Pizza",
      "basePrice": 10.9,
      "currency": "EUR",
      "ingredients": [
        { "id": "dough", "amountPerDish": 230, "unit": "g" },
        { "id": "tomato_sauce", "amountPerDish": 70, "unit": "g" },
        { "id": "mozzarella", "amountPerDish": 90, "unit": "g" },
        { "id": "salami", "amountPerDish": 60, "unit": "g" }
      ],
      "createdAt": "2025-11-29T11:00:00.000Z"
    }
  ]
}
```

---

## Prompt Sketch for `/api/parse-recipe`

The implementation can refine this, but the intent should be:

> You are helping a small restaurant digitize their menu.  
> The user gives you the name of a dish and a free-text description.  
> Your job is to extract:
>
> - `name` – short dish name
> - `basePrice` – numeric price in euros (no currency symbol, dot as decimal separator)
> - `currency` – always `"EUR"`
> - `ingredients` – an array of ingredient objects, each with:
>   - `id` – a normalized ingredient identifier in `snake_case`, e.g. `"tomato_sauce"`, `"mozzarella"`, `"salami"`
>   - `amountPerDish` – approximate numeric amount **per single dish**
>   - `unit` – one of `"g"`, `"ml"`, `"pcs"`, `"tbsp"`, `"tsp"` (prefer `"g"` and `"ml"` where possible)
>
> If the description does not specify exact amounts, infer **reasonable typical values** for a single dish based on your cooking knowledge.
>
> Examples:
>
> - A standard 30 cm pizza usually uses about 70–100 g tomato sauce and 70–120 g grated cheese.
> - A topping like salami on one pizza is typically 40–80 g.
>
> Only include real, essential ingredients. Do not include vague concepts like `"love"` or `"passion"`.
>
> Return **only** valid JSON in this exact TypeScript shape, with no extra text:
>
> ```ts
> {
>   name: string;
>   basePrice: number;
>   currency: "EUR";
>   ingredients: {
>     id: string;
>     amountPerDish: number;
>     unit: "g" | "ml" | "pcs" | "tbsp" | "tsp";
>   }
>   [];
> }
> ```
>
> Do not include explanations or comments. The output must be valid JSON only.

The endpoint implementation must treat the model output as untrusted and validate / coerce types before writing to the DB.

---

## Tech Choices – Postgres vs Convex vs Mastra

For the hackathon and this Phase 1 story:

- Use **PostgreSQL via docker-compose** as the primary database.
  - This aligns with **Mastra**, which also uses Postgres for chat history,
    so we keep a single storage technology.
- Skip Convex for now to avoid the complexity of two different backends.
- For DB access in Next.js, choose a simple tool you are comfortable with (e.g. Drizzle or Prisma). Even a thin `pg` client is enough for the hack.

Later phases can:

- Reuse the same Postgres instance for:
  - Dishes
  - Inventory snapshots
  - Agent runs / logs
  - Mastra chat history

This keeps the architecture simple, understandable for judges, and easy to expand after the event.

---

## Acceptance Criteria

1. When I open the app, I see the **“Teach me your dish”** section with:
   - Dish name input
   - Dish description textarea
   - “Understand this dish” button
2. When I enter a dish name and description and click **“Understand this dish”**:
   - I see a loading state.
   - After a successful AI call, a **Dish card** appears showing:
     - Name
     - Base price (with €)
     - Ingredient list with per-dish amounts and units.
3. After the dish is processed:
   - Record is stored in Postgres (using the docker-compose Postgres instance).
   - On reload, the dish appears in the **“Your dishes”** list without needing to call the AI again.
4. Error handling:
   - If the AI call fails or returns invalid data, the user sees a readable error message and no DB write happens.
5. Technical:
   - Gemini is called via the Vercel AI SDK Google provider on the **server** only.
   - DB credentials are loaded from environment variables, not hard-coded.
   - `docker-compose up -d db` is sufficient to start a working database for this feature.
