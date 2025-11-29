# Project Context

## About

**Project Name:** stock2sale
**Description:** A stock management and sales AI assistant for small restaurants.
**Phase:** Phase 3 (Promos) - AI-powered promo planning from recipes and inventory.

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

- **Current Focus:** Phase 3 complete. System can plan promos from inventory and recipes.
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
- **AI Integration:**
  - Model: `gemini-3-pro-preview` for all AI tasks (dish parsing, receipt analysis, promo planning).

## High-Level Architecture

The project uses the **Next.js App Router** architecture.

- **Database:** PostgreSQL instance running locally via `docker-compose`. Connection via `pg` pool (`lib/db.ts`).
- **Routing:** File-system based routing in the `app/` directory.
- **Rendering:** Mixed (Server Actions/API Routes for backend logic, Client Components for interactive UI).

## Project Structure

- `app/`:
  - `api/`: Backend API routes (`parse-recipe`, `dishes`, `parse-receipt`, `inventory`, `plan-promo`).
  - `page.tsx`: Main UI for Dish Teacher, Inventory & Promo Planning (Client Component).
- `lib/`: Shared utilities (`db.ts`, `types.ts` with promo types).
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
