# Yearwoven

**The moments we made in 2026, the wishes we carry into 2027.**

Yearwoven is a private-link memory wall and 2027 wish keepsake application. Creators can build a single wall for one person or launch a 3-wall gift set (creating up to 3 completely separate, isolated walls at once), invite friends and family to contribute memories, 2027 wishes, tiny plans, Open-When notes, and photos without requiring contributors to sign up, and gift the finished wall as a Surprise Reveal or printable Keepsake Poster.

---

## Features

- **Deco My Wall Full-Bleed 3D Scenes (Wall / Tree / House)**: Switch between **Cozy Fairy Wall**, **2026 Wish Tree**, **Cozy Gift House**, and an **Accessible List View** (hanging up to 12 gifts per page), crowned with 6 free selectable toppers (`star`, `ribbon-bow`, `crescent`, `crown`, `sparkle-heart`, `snow-globe`).
- **26 All-Free Shining Gifts & Chocolates, 5 Cute Fonts, and 5 Stationery Papers**: Friends pick from 26 free 2D/3D-shaded hanging charms (shining crystal bunny, sparkle bear, golden heart, shooting star, fairy jar, velvet chocolate box, strawberry chocolate, truffles, cupcake, hot cocoa, macaron, lollipop, ribbon gift box, plush teddy, snowglobe, mitten, love letter, polaroid, lantern, and more), style their note in 5 message fonts (`handwritten`, `rounded`, `diary`, `storybook`, `neat`), and choose from 5 tactile stationery papers (`cream-lined`, `strawberry-polka`, `mint-grid`, `starry-night`, `peach-gingham`).
- **Secret-Gift Mode (`gifts_only`, Default)**: Everyone with the link can admire the hanging chocolates, plushies, and gifts filling up the wall, while the messages and photos inside stay sealed server-side (`is_sealed: true`) so only the wall owner (or an unlocked recipient reveal link) can unwrap and read them. Creators can also choose open `link_can_view` walls.
- **2026 Rewind and Filters**: Browse memories chronologically by month (January through December 2026), filter by content type, or search by keyword.
- **Open-When Notes and Tiny Plans for 2027**: Contributors can seal time-locked Open-When notes (redacted server-side until their unlock date) and suggest small shared activities for 2027.
- **3-Wall Gift Set**: Create up to 3 separate recipient walls in one guided wizard, each with its own unguessable link, settings, and strict data isolation, with unlimited additional walls from the dashboard.
- **No-Account Guest Contributions**: Contributors open a share link or scan a QR code, review the clear visibility notice, and submit text and up to 3 photos without creating an account.
- **Surprise Reveal and Printable Keepsake Poster**: Schedule a future reveal time with a dedicated `/reveal/[token]` countdown link, and print or download a clean Keepsake Poster SVG.
- **Privacy and Moderation Controls**: Creator approval or immediate publishing, optional PIN protection with rate limiting, link regeneration/revocation, guest reporting, and full wall and account deletion (including private photo storage).

---

## Services Requiring Real Credentials

Yearwoven does not fabricate persistence, photo uploads, or emails. To run full end-to-end persistence and authentication, you must configure the following external services:

1. **Supabase Project (Required for Auth, PostgreSQL, and Storage)**
   - Provides PostgreSQL database hosting, Row Level Security, private `wall-photos` object storage, and Supabase Auth for wall owners across four sign-in methods:
     - **Instant Guest (Anonymous Sign-Ins)** — one-tap browser session (`signInAnonymously`) with in-app upgrade/linking to Google or Email & Password so owners can keep their walls across devices.
     - **Google OAuth** — one-tap sign-in and account linking (`signInWithOAuth` / `linkIdentity`).
     - **Email & Password** — standard account creation (`signUp`) and password sign-in (`signInWithPassword`).
     - **Email Magic Link** — passwordless OTP sign-in (`signInWithOtp`).
   - Friends and contributors hanging gifts, memories, wishes, or photos **never need an account**.
   - For production email deliverability (Magic Links and Email Sign-Up confirmation), configure a custom SMTP provider inside Supabase Dashboard -> Project Settings -> Auth -> SMTP Settings.
2. **Cloudflare Turnstile (Optional)**
   - Provides invisible/managed anti-abuse verification on guest contribution submissions.
   - If `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are omitted, the app runs normally and `/api/health` explicitly reports Turnstile as inactive.

Without Supabase credentials configured, public pages (`/`, `/sample`, `/privacy`) still render cleanly, while API routes return structured `503` responses indicating which environment variables are missing.

---

## Environment Variables Checklist

Copy `.env.example` to `.env.local` and supply real values:

| Variable | Required | Scope | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public | Canonical app URL (e.g., `http://localhost:3000` locally or your production domain) |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Public | Supabase publishable/anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only | Service role key used by Next.js server routes for validated guest access, signed URLs, and cascade cleanup |
| `PIN_COOKIE_SECRET` | Yes | Server-only | Strong random secret (32+ bytes) for HMAC-signing HttpOnly PIN unlock cookies |
| `CRON_SECRET` | Yes | Server-only | Secret protecting `POST /api/cron/cleanup-orphans` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Optional | Public | Cloudflare Turnstile site key |
| `TURNSTILE_SECRET_KEY` | Optional | Server-only | Cloudflare Turnstile secret key |

Generate secrets locally with Node:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Local Development Setup

### Prerequisites

- Node.js 20+ and npm
- A Supabase project (cloud or local Supabase CLI)

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/TejaPriyan/DecoMyWall.git
cd DecoMyWall
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env.local
```

Fill in your Supabase credentials and generated `PIN_COOKIE_SECRET` / `CRON_SECRET` values in `.env.local`.

### 3. Apply Supabase Migrations and Private Storage Bucket

Using the Supabase CLI (recommended):

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

Or run the SQL files manually in order inside the Supabase Dashboard SQL Editor:
1. `supabase/migrations/0001_initial_schema.sql` — creates tables, foreign keys, indexes, constraints, and triggers.
2. `supabase/migrations/0002_rls_and_storage.sql` — enables RLS on all tables, creates creator-scoped policies, blocks anonymous direct table access, and provisions the private `wall-photos` storage bucket (`public = false`, 5 MB limit, JPEG/PNG/WebP only).
3. `supabase/migrations/0003_cute_gifts_and_fonts.sql` — enables default `gifts_only` secret-gift visibility, adds wall `topper_key`, expands `ornament_variant` to cute hanging charms, and adds `message_font` and `paper_style` columns to `contributions`.
4. `supabase/migrations/0004_shining_gifts_and_house.sql` — expands `topper_key` to all 6 free toppers (`snow-globe` included) and `ornament_variant` to all 26 free shining gifts and chocolates for Wall, Tree, and House scenes.

Also configure Supabase Auth providers and callback URLs in Supabase Dashboard:
- **Authentication -> Settings**: Enable **Allow anonymous sign-ins** (for Instant Guest wall creation; also enabled in `supabase/config.toml` for local dev) and **Enable manual linking** if you want guest sessions to link a Google account cleanly.
- **Authentication -> Sign In / Providers -> Google**: Enable Google and add your OAuth Client ID and Secret (optional, required for Google sign-in and linking).
  - In Google Cloud Console, add Supabase's OAuth callback to the same client: `https://<your-project-ref>.supabase.co/auth/v1/callback`. This is different from the app callback configured below.
- **Authentication -> Sign In / Providers -> Email**: Keep Email enabled for Email & Password sign-in/sign-up and Magic Links.
- **Authentication -> URL Configuration**:
  - Site URL: `http://localhost:3000` (or production URL)
  - Redirect URLs: `http://localhost:3000/api/auth/callback` (and `https://your-domain.com/api/auth/callback`)

### 4. Optional: Load Fictional Development Seed Data

`supabase/seed.sql` contains purely fictional development data (3 separate walls for Alex, Sam, and Jordan with 2026 memories, 2027 wishes, tiny plans, and Open-When notes). **Do not run `seed.sql` in production.**

With Supabase local development (`supabase db reset`), `seed.sql` runs automatically, or you can apply it to a staging/dev database manually via the SQL Editor after ensuring a matching dev auth user exists as documented in the header of `supabase/seed.sql`.

### 5. Run the Development Server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser. Visit `/sample` to explore the interactive fictional sample wall without signing in, or `/api/health` to verify your configuration status.

---

## Scripts and Automated Tests

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run typecheck` | Run TypeScript strict type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the codebase |
| `npm test` | Run the full Vitest test suite (`vitest run`) |
| `npm run test:watch` | Run Vitest in interactive watch mode |

The automated test suite under `tests/` covers:
- **Auth Helpers and Provider Configuration (`tests/auth-and-config.test.ts`)**: `resolveSafeNextPath` open-redirect hardening, `extractUserDisplayName` metadata extraction, `formatSupabaseAuthError` error mapping, `fetchPublicAuthProviderFlags` GoTrue settings parsing/fallbacks, and multi-method auth wiring across `AuthClient`, `CreateWallWizard`, `DashboardClient`, and `/api/auth/callback`.
- **SEO, AEO, and GEO (`tests/seo-aeo-geo.test.ts`)**: Schema.org JSON-LD builders and XSS serialization (`WebSite`, `WebApplication`, `HowTo`, `FAQPage`, `BreadcrumbList`), AI/search crawler `robots.txt` privacy boundaries, PWA `manifest.webmanifest`, `llms.txt` / `llms-full.txt`, and repository security/CI/community docs.
- **Wall Isolation (`tests/wall-isolation.test.ts`)**: 3-wall gift set uniqueness, cross-wall query isolation, and cascade deletion with storage cleanup.
- **Guest Posting and Authorization (`tests/guest-posting-and-authz.test.ts`)**: No-account submissions, `allow_anonymous` / `allow_photos` / closed-wall enforcement, cross-guest and cross-creator access denial, and PIN protection with rate limiting.
- **Reveal Gating and Moderation (`tests/reveal-and-moderation.test.ts`)**: Default `gifts_only` server-side sealing for visitors vs. owner/reveal unwrapping, all 26 free cute/shining charms + 5 fonts + 5 stationery papers + 6 free toppers, immediate vs. creator approval, exclusion of pending/hidden/removed posts, time-locked Open-When redaction, Surprise Reveal gating, and DTO field redaction.
- **Image Validation and EXIF Stripping (`tests/image-validation.test.ts`)**: Magic-byte validation for JPEG/PNG/WebP, EXIF GPS/Make stripping via `sharp`, display + thumbnail generation, and rejection of disguised SVGs, GIFs, executables, oversized files (> 5 MB), and > 3 images.
- **RLS and Migration Audits (`tests/rls-and-migrations.test.ts`)**: Verifies RLS enablement across all tables, creator-scoped policies, zero open anonymous access, and private `wall-photos` bucket configuration.
- **Sanitization and Copy Checks (`tests/sanitize-and-copy.test.ts`)**: XSS/script stripping, invitation template interpolation, and search-engine exclusion (`robots.ts` and `sitemap.ts`).
- **No-Emoji Policy (`tests/no-emoji.test.ts`)**: Scans source, artwork, SQL, and documentation files to guarantee zero Unicode emoji characters.

---

## SEO, AEO, and GEO Discovery Endpoints

Public landing and information pages (`/`, `/sample`, `/privacy`) expose structured metadata and crawler guidance while keeping all personal walls strictly private (`noindex, nofollow`):

| Endpoint | Purpose |
| --- | --- |
| `/robots.txt` | Allows `*` and AI crawlers (`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `Googlebot`, `Bingbot`) on public pages only; disallows `/w/`, `/reveal/`, `/dashboard`, `/api/`, `/auth`, `/create` |
| `/sitemap.xml` | Lists public pages only (`/`, `/sample`, `/privacy`); never exposes personal walls |
| `/manifest.webmanifest` | Web app manifest (`Yearwoven — Deco My Wall`) |
| `/opengraph-image`, `/twitter-image` | Dynamic `1200x630` PNG social preview cards |
| `/llms.txt`, `/llms-full.txt` | Structured GEO Markdown summaries following `llmstxt.org` |

---

## Deployment Guide

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the full production checklist covering Supabase setup, CloudPages / Node.js VPS hosting, Vercel, Cloudflare Pages/Workers `sharp` compatibility notes, and post-deploy verification.

### Quick Vercel Summary

1. Import `https://github.com/TejaPriyan/DecoMyWall` in Vercel.
2. Add all required environment variables from `.env.example` (set `NEXT_PUBLIC_SITE_URL` to your production HTTPS domain).
3. Update Supabase Auth Redirect URLs to include `https://<your-domain>/api/auth/callback`.
4. Deploy and schedule daily `POST https://<your-domain>/api/cron/cleanup-orphans` calls with `CRON_SECRET`.

---

## Project Documentation & Policies

- [docs/DATA_MODEL_AND_PERMISSIONS.md](docs/DATA_MODEL_AND_PERMISSIONS.md) — database schema, RLS matrix, PIN/rate-limit design, media processing pipeline, and deletion guarantees.
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — production deployment guide (Supabase, CloudPages/VPS, Vercel, Cloudflare notes, SEO/GEO checklist).
- [CONTRIBUTING.md](CONTRIBUTING.md) — development workflow, required checks, and privacy/zero-emoji guardrails.
- [SECURITY.md](SECURITY.md) — vulnerability reporting and security architecture overview.
- [LICENSE](LICENSE) — MIT License.
