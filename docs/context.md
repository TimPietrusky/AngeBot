# Project Context

## About

**Project Name:** stock2sale
**Description:** A stock management and sales AI assistant for small restaurants.
**Phase:** Phase 1 (Dish Teacher) - Digitizing menu items from natural language descriptions.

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

- **Current Focus:** Phase 1 - Dish Digitization.
- **Completed:**
  - Postgres setup via Docker Compose.
  - Backend API for parsing recipes using Gemini (`/api/parse-recipe`).
  - Frontend UI for "Teach me your dish" flow.
- **AI Integration:**
  - Validated: Gemini models (via `test-gemini.ts` and production usage in `app/api/parse-recipe`).
  - Model: `gemini-3-pro-preview` used for dish parsing.
  - Validated: `gemini-3-pro-image-preview` for image generation.
  - Validated: Gemini vision for image analysis (receipt extraction via `test-receipt-vision.ts`).
- **Key Insights:**
  - Image generation: `generateText()` with `responseModalities: ["IMAGE"]`.
  - Image input: Use `messages` with content parts containing `{ type: "image", image: "data:mime;base64,..." }`.

## High-Level Architecture

The project uses the **Next.js App Router** architecture.

- **Database:** PostgreSQL instance running locally via `docker-compose`. Connection via `pg` pool (`lib/db.ts`).
- **Routing:** File-system based routing in the `app/` directory.
- **Rendering:** Mixed (Server Actions/API Routes for backend logic, Client Components for interactive UI).

## Project Structure

- `app/`:
  - `api/`: Backend API routes (`parse-recipe`, `dishes`).
  - `page.tsx`: Main UI for Dish Teacher (Client Component).
- `lib/`: Shared utilities (`db.ts`, `types.ts`).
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
