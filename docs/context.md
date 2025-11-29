# Project Context

## About

**Project Name:** stock2sale
**Description:** This project is a web application built with Next.js. Currently, it is in the initial setup phase, initialized with `create-next-app`.
**Purpose:** (To be defined - implied to be related to stock management or sales based on the directory name).

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **UI Library:** [React 19](https://react.dev/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Package Manager:** [pnpm](https://pnpm.io/) (inferred from lockfile)
- **Linting:** ESLint

## Status & Experiments

- **AI Integration:** actively testing various AI models using Vercel AI SDK.
- **Model Exploration:**
  - Validated: Gemini models (via `test-gemini.ts`).
  - Validated: `gemini-3-pro-image-preview` for image generation (via `test-banana.ts`).
- **Key Insight:** Gemini image models (e.g., `gemini-3-pro-image-preview`) use `generateText()` with `responseModalities: ["IMAGE"]`, NOT `generateImage()`. The `google.image()` method is only for Imagen models.
- **Future Direction:** exploring diverse AI providers and custom model configurations to ensure robust AI capabilities.

## High-Level Architecture

The project uses the **Next.js App Router** architecture.

- **Routing:** File-system based routing in the `app/` directory.
- **Rendering:** React Server Components (RSC) are the default. Client Components are opted-in via `'use client'`.
- **Styling:** Global styles defined in `app/globals.css` with Tailwind utilities.

## Project Structure

- `app/`: Contains the application source code, routes, and layouts.
  - `layout.tsx`: Root layout component.
  - `page.tsx`: Homepage component.
  - `globals.css`: Global CSS file including Tailwind directives.
- `public/`: Static assets (images, icons).
- `next.config.ts`: Next.js configuration.
- `tsconfig.json`: TypeScript configuration.
- `package.json`: Project dependencies and scripts.

## Getting Started for Contributors

1.  **Prerequisites:** Node.js (LTS recommended), pnpm.
2.  **Setup:**
    ```bash
    pnpm install
    ```
3.  **Development Server:**
    ```bash
    pnpm dev
    ```
    Open [http://localhost:3000](http://localhost:3000) to view the app.
4.  **Building:**
    ```bash
    pnpm build
    ```
5.  **Linting:**
    ```bash
    pnpm lint
    ```

## Key Conventions

- **React 19:** This project uses React 19, which introduces new features like Actions and improved hooks.
- **Tailwind v4:** Note that Tailwind v4 configuration might differ slightly from v3 (e.g., CSS-first configuration).
