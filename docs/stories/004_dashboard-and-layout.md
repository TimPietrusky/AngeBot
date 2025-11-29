# 004_dashboard-and-layout – Split flows + light-mode UI (Phase 4)

## Title

Turn the prototype into a clean, multi-page light-mode app with a clear dashboard story.

---

## Problem

Right now, everything lives on **one dark page**:

- Teaching dishes
- Uploading receipts
- Running the stock agent

This is great for rapid prototyping, but:

- It feels like a dev tool, not a product.
- It is harder for judges / restaurant owners to understand the **story** of the product.
- The UI does not visually highlight the **core value**: “You’re about to lose money on stock; here’s the promo I created for you.”
- Many restaurant owners are more used to **simple, light-mode dashboards** than dark, developer-centric UIs.

We need to turn the prototype into a product-like experience that:

- Tells a clear story at a glance.
- Separates flows into simple pages.
- Looks friendly and trustworthy for non-technical users.
- Still feels modern enough to stand out in a hackathon demo.

---

## Goal

Create a **light-mode, multi-page layout** with a central **Dashboard** and three focused pages:

1. **Dashboard (`/`)**
   - High-level status: dishes, inventory health, promo suggestion.
   - Clear CTAs to go to each step.
2. **Dishes (`/dishes`)**
   - Manage “Teach me your dish” flow from 001_recipe.
3. **Inventory (`/inventory`)**
   - Upload receipt + view inventory from 002_inventory.
4. **Promo (`/promo`)**
   - Run stock agent + view promo & mock Uber patch from 003_promos.

The Dashboard becomes the place where the user **feels the magic**: “You’re at risk with salami; here’s the promo I created.”

---

## Information Architecture & Navigation

### Routes

- `/` – Dashboard
- `/dishes` – Dishes setup + list
- `/inventory` – Receipts upload + inventory table
- `/promo` – Stock agent + promo preview

### Navigation Component

- Use a **top navigation bar** (light theme) with:
  - App name/logo on the left: `Stock2Sale` (simple text logo is fine).
  - Nav links: `Dashboard`, `Dishes`, `Inventory`, `Promo`.
  - The current page is visually highlighted (accent underline or pill).

Top nav keeps things familiar for non-technical users and works well in your 2-minute video.

---

## Visual Design – Light Mode

### Overall theme

- **Background:** very light gray or off-white (`#f5f5f5` or similar).
- **Cards:** white backgrounds with soft shadows and rounded corners.
- **Accent color:** pick a single strong accent (e.g. green for “fresh/stock” or orange for “promo”) and use it consistently for:
  - Buttons
  - Highlights
  - Status pills

### Typography

- Large, warm **H1** on Dashboard: e.g. “Stop throwing food away.”
- Subheading explaining the app in one sentence:  
  > “Stock2Sale turns your receipts and recipes into smart promos that sell stock before it expires.”
- Clear section titles on each page (“Your dishes”, “Inventory snapshot”, “Current promo”).

### Components

- Use card-based layout (e.g. shadcn `Card` components) for:
  - Summary stats on Dashboard.
  - Forms and tables on sub-pages.
- Use a friendly **sans-serif** font (system default is fine).

### Layout

- Max-width container (~1200px), centered, with generous spacing.
- Clear vertical rhythm: each section separated by visible space and section titles.

---

## Page-by-Page UX

### 1. Dashboard (`/`)

This is the **storytelling page** for judges and restaurant owners.

#### Hero section

- **H1:** “Stop throwing food away.”
- **Subtext:** one concise sentence about value.
- **Primary CTA button:** “Add your first dish” (links to `/dishes`).
- **Secondary CTA:** “Scan today’s receipt” (links to `/inventory`).

#### Summary cards row

Three small cards in a row:

1. **Dishes card**
   - Label: “Dishes configured”
   - Value: e.g. `1 dish`
   - Description: “You’ve taught us: Salami Pizza”
   - CTA link: “Manage dishes → /dishes”

2. **Inventory health card**
   - Label: “Inventory health”
   - Status pill: `At risk` / `OK`
   - Description: e.g. “Salami expiring in 3 days”
   - CTA link: “View inventory → /inventory`

3. **Promo card (mini)**
   - Label: “Suggested promo”
   - Value: e.g. “Salami Weekend -30%”
   - Description: “Ready to push to Uber Eats”
   - CTA link: “See details → /promo`

> For the hack, you can compute these directly from DB + last promo response (or stub if needed).

#### Promo spotlight section

If a promo exists (after running the stock agent):

- Show a **larger card** with:
  - Title: promo title (e.g. “Salami Weekend”)
  - Short line: “30% off Salami Pizza for 3 days”
  - Text: “Because you have 5,000 g of salami expiring in 3 days.”
  - Button: “Open promo details” → `/promo`

If no promo yet:

- Show a placeholder card:
  > “No promo yet. Upload a receipt and let us plan one for you.”  
  > Buttons: “Scan receipt” (→ `/inventory`), “Add dishes” (→ `/dishes`).

### 2. Dishes page (`/dishes`)

Move the **001_recipe** flow here.

Sections:

1. **Header row**
   - Title: “Dishes & recipes”
   - Subtext: “Teach Stock2Sale what you serve so we can link stock to dishes.”

2. **Add dish card**
   - Card with:
     - Dish name field
     - Description / recipe textarea
     - Button: “Understand this dish”
   - Light-mode styling, same logic as current implementation.

3. **Dishes table**
   - Below the card: table of dishes with columns:
     - Name
     - Price
     - Number of ingredients
   - Small pill or icon for each dish that is “in use” in promos (optional if time).

### 3. Inventory page (`/inventory`)

Move the **002_inventory** flow here.

Sections:

1. **Header row**
   - Title: “Inventory from receipts”
   - Subtext: “Upload your latest delivery receipt. We’ll read the items and track your stock.”

2. **Upload card**
   - Drag-and-drop image upload + “Choose file” button.
   - Button: “Read this receipt”.
   - Show progress state while analyzing.

3. **Inventory table card**
   - Title: “Latest inventory snapshot”
   - Metadata line: “Last updated: <timestamp>”
   - Table columns:
     - Ingredient name
     - Quantity
     - Expiry date
     - Max dishes (if known)
   - Use subtle colored pills to highlight risky items (e.g. red/orange for “expiring soon”).

### 4. Promo page (`/promo`)

Move the **003_promos** flow here.

Sections:

1. **Header row**
   - Title: “Promo from your stock”
   - Subtext: “We use your recipes and inventory to design a promo that prevents waste.”
   - Button: “Re-run stock agent” (calls `/api/plan-promo`).

2. **Promo plan card**
   - Same as before, but in light style.
   - Show:
     - Title
     - Discount
     - Duration
     - Table of dishes with old/new prices.

3. **Fake Uber preview card**
   - Mobile-style frame with promo banner + items.
   - Light green or branded accent for promo items.

4. **Explanation bubble**
   - Chat-like bubble with reasoning text from `promoPlan.explanation`.

5. **JSON patch panel**
   - Collapsible “What we would send to Uber Eats” section.
   - Pretty-printed JSON + “Send to Uber (sandbox)” button (simulated).

---

## Technical Notes

- Use Next.js App Router routes for `/`, `/dishes`, `/inventory`, `/promo`.
- Share layout via `app/(main)/layout.tsx` with:
  - Top nav
  - Main `<main className="max-w-5xl mx-auto px-4 py-8">` container
- Reuse existing server endpoints:
  - `/api/parse-recipe`
  - `/api/parse-receipt`
  - `/api/plan-promo`

No backend changes are required beyond moving components into separate route segments and adjusting data fetching to each page.

---

## Acceptance Criteria

1. **Multi-page navigation**
   - There is a top navigation bar with links to Dashboard, Dishes, Inventory, Promo.
   - Clicking the links navigates to the correct pages without a full reload.
   - The current page is visually highlighted.

2. **Light-mode theme**
   - Background is light, cards are white, text is dark.
   - Primary actions use a consistent accent color.
   - No remaining dark-mode-only sections.

3. **Dashboard**
   - Shows a hero section with a clear value statement and two CTAs.
   - Shows three summary cards: Dishes, Inventory health, Suggested promo.
   - If a promo exists, a promo spotlight card is visible with a button to the Promo page.

4. **Dishes page**
   - Contains the “Teach me your dish” form and stores dishes as before.
   - Shows a table of existing dishes in a light-mode card.

5. **Inventory page**
   - Contains the receipt upload + “Read this receipt” flow.
   - Shows the latest inventory snapshot in a card with table rows.
   - Risky items are visually highlighted (e.g. colored pill or icon).

6. **Promo page**
   - Allows running `/api/plan-promo` via a button.
   - Displays promo details, fake Uber preview, explanation bubble, and JSON patch.
   - “Send to Uber (sandbox)” shows a success message and does not crash.

7. **Demo readiness**
   - With one configured dish, one uploaded receipt, and one generated promo, the Dashboard tells a coherent story **without needing explanation**:
     - What dishes exist.
     - That there is stock at risk.
     - That a promo is ready to go.
