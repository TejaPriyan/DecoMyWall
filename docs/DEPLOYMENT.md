# Yearwoven (Deco My Wall) Deployment Guide

This guide covers everything required to deploy Yearwoven from `https://github.com/TejaPriyan/DecoMyWall` to production safely, including Supabase setup, Node.js / CloudPages VPS hosting, Vercel, Cloudflare Pages/Workers compatibility notes, and post-deploy SEO/AEO/GEO verification.

---

## 1. Supabase Production Checklist (Required First)

Yearwoven uses Supabase for PostgreSQL persistence, Row Level Security (RLS), private photo storage (`wall-photos`), and creator authentication.

### 1.1 Apply Database Migrations & Private Storage Bucket

Apply all four SQL migrations in order (either via `supabase db push` or the Supabase Dashboard SQL Editor):
1. `supabase/migrations/0001_initial_schema.sql` — tables (`profiles`, `walls`, `contributions`, `contribution_media`, `wall_invites`, `reports`, `rate_limit_buckets`), triggers, composite FKs, and `consume_rate_limit()` RPC.
2. `supabase/migrations/0002_rls_and_storage.sql` — enables RLS on every table, revokes direct `anon` access, creates creator-scoped policies, and provisions the private `wall-photos` bucket (`public = false`, 5 MB max, JPEG/PNG/WebP).
3. `supabase/migrations/0003_cute_gifts_and_fonts.sql` — sets default `gifts_only` secret-gift visibility, wall `topper_key`, `message_font`, and `paper_style`.
4. `supabase/migrations/0004_shining_gifts_and_house.sql` — expands `topper_key` to all 6 free toppers (`snow-globe` included) and `ornament_variant` to all 26 free charms.

**Do NOT run `supabase/seed.sql` in production** (it contains fictional development data only).

### 1.2 Configure Supabase Authentication

In Supabase Dashboard:
1. **Authentication -> URL Configuration**:
   - **Site URL**: `https://your-domain.com`
   - **Redirect URLs**: Add `https://your-domain.com/api/auth/callback`
2. **Authentication -> Settings**:
   - Enable **Allow anonymous sign-ins** (powers one-tap **Instant Guest** wall creation).
   - Enable **Manual linking** if you want guest sessions to link a Google account via `linkIdentity()`.
3. **Authentication -> Sign In / Providers**:
   - **Email**: Enabled for Email & Password sign-in/sign-up and Magic Links.
   - **Google** *(optional)*: Enable and supply your Google OAuth Client ID and Secret.
4. **Project Settings -> Auth -> SMTP Settings**:
   - Configure a custom SMTP provider for reliable production Magic Link and sign-up confirmation delivery.

### 1.3 Production Environment Variables

Generate strong 32+ byte random secrets for `PIN_COOKIE_SECRET` and `CRON_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Configure all required variables (see `.env.example`):
- `NEXT_PUBLIC_SITE_URL=https://your-domain.com`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` *(server-only)*
- `PIN_COOKIE_SECRET` *(server-only)*
- `CRON_SECRET` *(server-only)*
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` *(optional)*
- `TURNSTILE_SECRET_KEY` *(optional, server-only)*

---

## 2. Hosting Options

### Option 1: CloudPages / VPS Node.js Hosting (`cloudpages.cloud` / Ubuntu Node 20+ + PM2/Nginx)

Standard Linux Node.js servers support native `sharp` binaries out of the box with zero edge runtime limitations.

1. Provision an Ubuntu server (managed via CloudPages or direct SSH) with **Node.js 20+**, **npm**, **PM2**, and **Nginx** (with TLS/Let's Encrypt).
2. Clone and build the application:
   ```bash
   git clone https://github.com/TejaPriyan/DecoMyWall.git
   cd DecoMyWall
   npm ci
   ```
3. Create `.env.local` (or inject environment variables in your process manager) with your production values (`NODE_ENV=production`, `NEXT_PUBLIC_SITE_URL=https://your-domain.com`, etc.).
4. Build and start with PM2:
   ```bash
   npm run build
   pm2 start npm --name "yearwoven" -- start
   pm2 save
   ```
5. Reverse-proxy HTTPS traffic (`443`) to `http://127.0.0.1:3000` in Nginx (HTTPS is required so `Secure` HttpOnly PIN cookies and Supabase Auth callbacks work properly).
6. Schedule daily cleanup of orphaned uploads and expired rate-limit buckets via crontab:
   ```bash
   0 3 * * * curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" https://your-domain.com/api/cron/cleanup-orphans > /dev/null
   ```

---

### Option 2: Vercel (Recommended Serverless Full-Stack Next.js 15 + `sharp`)

Vercel provides first-class Node.js Serverless Functions for Next.js 15 App Router routes, `next/og` image generation, and native `sharp` support.

1. Import `https://github.com/TejaPriyan/DecoMyWall` in the Vercel Dashboard.
2. Add all environment variables from `.env.example` under **Project Settings -> Environment Variables** (set `NEXT_PUBLIC_SITE_URL` to your production `https://` domain).
3. Update Supabase Dashboard -> **Authentication -> URL Configuration** to include `https://your-domain.com/api/auth/callback`.
4. Deploy.
5. Configure a scheduled Vercel Cron or external scheduler to send an authenticated `POST` request to `https://your-domain.com/api/cron/cleanup-orphans` with `Authorization: Bearer <CRON_SECRET>` (or `x-cron-secret`).

---

### Option 3: Cloudflare Pages / Workers (`wrangler` / `@opennextjs/cloudflare` or `vinext`)

> **Important Compatibility Note on `sharp`:**
> `src/lib/media/process-image.ts` uses the native C++ **`sharp`** library (`node:buffer`, libvips) for server-side image decoding, resizing, and EXIF/GPS stripping. Cloudflare Workers (`workerd` Edge runtime) **cannot execute native Node C++ `.node` binaries (`sharp`) directly**.

If deploying the frontend/app on Cloudflare Pages/Workers using `@opennextjs/cloudflare` (or `wrangler`):
- Either **disable photo uploads (`allow_photos = false`)** / adapt `src/lib/media/process-image.ts` to use **Cloudflare Images** or a **WASM image processor** (while preserving magic-byte checks and full EXIF stripping), **OR**
- Proxy `POST /api/guest/walls/[slug]/contributions` to a companion Node.js service (e.g., Option 1 VPS or Option 2) where native `sharp` runs.

For static or adapter-based Cloudflare testing with Wrangler:
```bash
npm install -D @opennextjs/cloudflare wrangler
npx opennextjs-cloudflare build
npx wrangler deploy
```
Set `NEXT_PUBLIC_SITE_URL`, Supabase keys, `PIN_COOKIE_SECRET`, and `CRON_SECRET` as Cloudflare Pages/Worker secrets/vars.

---

## 3. Post-Deploy SEO, AEO, and GEO Verification Checklist

After deploying to your production domain (`https://your-domain.com`), verify every endpoint returns HTTP `200` with accurate host URLs and strict privacy boundaries:

1. **`/api/health`**: Confirm `supabaseConfigured: true`, `supabaseAdminConfigured: true`, and `pinSecretConfigured: true`.
2. **`/robots.txt`**: Confirm public routes (`/`, `/sample`, `/privacy`, `/llms.txt`, `/llms-full.txt`) are allowed for `*` and AI/search crawlers (`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `Googlebot`, `Bingbot`), while `/w/`, `/reveal/`, `/dashboard`, `/api/`, `/auth`, and `/create` remain disallowed.
3. **`/sitemap.xml`**: Confirm ONLY `/`, `/sample`, and `/privacy` appear (zero personal wall URLs).
4. **`/manifest.webmanifest`**: Confirm `name`, `short_name: "Deco My Wall"`, `#0b2522` colors, and SVG icon links load cleanly.
5. **`/opengraph-image` and `/twitter-image`**: Confirm `1200x630` PNG images render cleanly (`Content-Type: image/png`).
6. **`/llms.txt` and `/llms-full.txt`**: Confirm concise and detailed GEO summaries load cleanly with zero personal wall slugs.
7. **JSON-LD & Privacy Headers**:
   - Inspect `/` HTML source to verify Schema.org `@graph` (`WebSite`, `Organization`, `WebApplication`, `HowTo`, `FAQPage`, `BreadcrumbList`) and confirm FAQ answers match the visible FAQ section.
   - Confirm `/w/test-slug` and `/reveal/test-token` emit `X-Robots-Tag: noindex, nofollow, noarchive` headers and `<meta name="robots" content="noindex, nofollow">` tags, and global responses include `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY`.
