# Project Context

## About

**Project Name:** AngeBot (formerly stock2sale)
**Description:** A stock management and sales AI assistant for small restaurants. Turns receipts and recipes into smart promos that sell stock before it expires.
**Phase:** Phase 4 (Dashboard & Layout) - Multi-page light-mode app with clear dashboard story.

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **UI Library:** [React 19](https://react.dev/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Database:** PostgreSQL 16 (via Docker Compose)
- **AI:** Vercel AI SDK (Google Gemini)
- **Validation:** Zod
- **Package Manager:** [pnpm](https://pnpm.io/)

## Status & Experiments

- **Current Focus:** Phase 4 complete. Multi-page layout with light-mode theme and dashboard.
- **Completed:**
  - **Phase 1 (Dish Teacher):**
    - Backend API for parsing recipes using Gemini (`/api/parse-recipe`).
    - Frontend UI for "Teach me your dish" flow.
  - **Phase 2 (Inventory):**
    - Backend API for receipt parsing via Gemini Vision (`/api/parse-receipt`).
    - Inventory data model and Postgres persistence (`inventory_snapshots` table).
    - Frontend UI for receipt upload and inventory visualization.
    - Client-side "Max dishes" calculation logic.
  - **Phase 3 (Promos):**
    - Backend API for AI promo planning (`/api/plan-promo`).
    - Risk analysis for expiring ingredients.
    - Mock Uber Eats menu patch generation.
    - Frontend UI with promo card, Uber preview, and explanation bubble.
  - **Phase 4 (Dashboard & Layout):**
    - Multi-page layout with routes: `/`, `/dishes`, `/inventory`, `/promo`.
    - Top navigation bar with AngeBot branding and logo.
    - Light-mode theme with consistent accent color.
    - Dashboard with hero section, summary cards, and promo spotlight.
    - Separated flows into focused pages.
- **AI Integration:**
  - Model: `gemini-3-pro-preview` for all AI tasks (dish parsing, receipt analysis, promo planning).

## High-Level Architecture

The project uses the **Next.js App Router** architecture with a multi-page layout.

- **Database:** PostgreSQL instance running locally via `docker-compose`. Connection via `pg` pool (`lib/db.ts`).
- **Routing:** File-system based routing in the `app/` directory with routes for dashboard, dishes, inventory, and promo.
- **Rendering:** Mixed (Server Actions/API Routes for backend logic, Client Components for interactive UI).
- **Layout:** Shared root layout with top navigation bar.

## Project Structure

- `app/`:
  - `layout.tsx`: Root layout with navigation bar.
  - `page.tsx`: Dashboard with hero, summary cards, promo spotlight.
  - `dishes/page.tsx`: Dish teaching form and dishes table.
  - `inventory/page.tsx`: Receipt upload and inventory table.
  - `promo/page.tsx`: Stock agent and promo preview with Uber patch.
  - `api/`: Backend API routes (`parse-recipe`, `dishes`, `parse-receipt`, `inventory`, `plan-promo`).
- `lib/`: Shared utilities (`db.ts`, `types.ts` with promo types).
- `public/`: Static assets including `angebot-logo.png`.
- `scripts/`: Maintenance and test scripts (`init-db.ts`, `test-gemini.ts`).
- `docker-compose.yml`: Database infrastructure.

## Getting Started

1.  **Prerequisites:** Node.js, pnpm, Docker.
2.  **Setup:**
    ```bash
    pnpm install
    docker-compose up -d db
    npx tsx scripts/init-db.ts # Initialize DB schema
    ```
3.  **Development Server:**
    ```bash
    pnpm dev
    ```
