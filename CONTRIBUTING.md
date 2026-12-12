# Contributing to Yearwoven (Deco My Wall)

Thank you for helping improve Yearwoven! Follow these guidelines so every change keeps the app cozy, secure, fast, and accessible.

---

## Prerequisites

- **Node.js 20+** and **npm**
- A **Supabase** project (cloud or local Supabase CLI) if testing full persistence and auth flows

## Getting Started

1. Fork or clone the repository and install dependencies:
   ```bash
   git clone https://github.com/TejaPriyan/DecoMyWall.git
   cd DecoMyWall
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your local environment values when testing Supabase features. (Public routes `/`, `/sample`, and `/privacy` plus the full Vitest suite run without live Supabase credentials.)
3. Create a feature branch from `main` for your changes.

---

## Required Quality Checks

Before opening a pull request, every change MUST pass all four commands with zero errors and zero warnings:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Note that `.github/workflows/ci.yml` runs these exact checks on every push and pull request targeting `main`.

---

## Project Guardrails

1. **Zero Unicode Emojis**: `tests/no-emoji.test.ts` scans `src/`, `public/`, `supabase/`, `docs/`, `README.md`, and `.env.example` and fails the build if any Unicode emoji character is present. Always use the original inline SVG icons and charms in `src/components/artwork/` instead.
2. **Strict Wall Isolation & Server-Side Privacy**:
   - Never expose `SUPABASE_SERVICE_ROLE_KEY`, `PIN_COOKIE_SECRET`, `CRON_SECRET`, or `TURNSTILE_SECRET_KEY` in client components.
   - Never leak sealed (`gifts_only`), unrevealed (`reveal_at` / `open_when_reveal_at`), pending, hidden, or removed content in guest DTOs.
   - Never use `localStorage` as a database or fabricate successful writes/emails when Supabase is unconfigured.
3. **Search Engine Exclusion**: Keep `noindex, nofollow` metadata/headers and `robots.txt` / `sitemap.xml` exclusions intact for `/w/*`, `/reveal/*`, `/dashboard`, `/create`, `/auth`, and `/api/*`.
4. **Accessibility & Reduced Motion**: Maintain WCAG AA+ contrast across all themes and stationery papers, label every form control with `id` and `name`, and honor `@media (prefers-reduced-motion: reduce)` and `[data-reduced-motion="true"]`.
5. **Local Assets Only**: Do not introduce external stock image URLs or remote font/image CDNs; keep artwork local under `src/components/artwork/` and `public/assets/`.
