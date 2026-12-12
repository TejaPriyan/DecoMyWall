# Security Policy

## Reporting a Vulnerability

If you discover a security issue, privacy leak, authorization bypass, or cross-wall isolation bug in Yearwoven (Deco My Wall), please report it responsibly rather than opening a public issue with exploit details.

- **Contact**: Open a private security advisory on the repository (`https://github.com/TejaPriyan/DecoMyWall/security/advisories`) or contact the repository maintainer directly via GitHub.
- **What to Include**: A clear description of the issue, affected route or file path, minimal reproduction steps, and potential impact.
- **Response Target**: Reports are triaged promptly, with fixes verified by automated regression tests under `tests/`.

---

## Security Architecture and Privacy Controls

Yearwoven is designed around strict per-wall isolation and server-side enforcement:

1. **Row Level Security (RLS)**:
   - Enabled on all 7 PostgreSQL tables (`profiles`, `walls`, `contributions`, `contribution_media`, `wall_invites`, `reports`, `rate_limit_buckets`).
   - Direct `anon` table privileges are completely revoked (`REVOKE ALL ... FROM anon`); authenticated creators can only access walls where `creator_id = auth.uid()` and child rows belonging to their own walls.
   - Composite same-wall foreign keys (`UNIQUE (id, wall_id)`) enforce wall boundaries inside the database schema itself.
2. **Unguessable Cryptographic Wall Slugs & Invite Tokens**:
   - Every wall gets a 192-bit (24 random bytes, 32-character base64url) `random_slug`.
   - Invite and Surprise Reveal tokens use 256-bit random tokens stored as SHA-256 digests (`token_hash`) so raw tokens are never stored at rest.
3. **Server-Side Redaction & Gating**:
   - In default `gifts_only` mode, non-owner guest reads and guest submission responses redact all message bodies, plans, Open-When notes, and signed photo URLs (`is_sealed: true`, `media: []`).
   - Time-locked Open-When notes (`open_when_reveal_at > now()`) and future Surprise Reveal walls (`reveal_at > now()`) never leak unrevealed content in API responses.
   - Pending, hidden, and removed contributions are strictly excluded from guest reads and default keepsake poster exports.
4. **Wall PIN Protection & Rate Limiting**:
   - Wall PINs are hashed per wall with Node `crypto.scryptSync` + 16-byte random salt and verified with `crypto.timingSafeEqual`.
   - Successful PIN verification issues an `HttpOnly`, `SameSite=Lax` (and `Secure` in production) HMAC-SHA256 cookie bound strictly to that wall's slug and PIN version fingerprint.
   - PIN verification, guest submissions, and guest reports enforce sliding-window rate limits backed by PostgreSQL (`consume_rate_limit`).
5. **Media Validation, EXIF Stripping & Private Storage**:
   - Uploaded images undergo binary magic-byte inspection (`image/jpeg`, `image/png`, `image/webp` only, max 5 MB, max 3 per post). SVGs (even disguised as `.jpg`), GIFs, scripts, and executables are strictly rejected.
   - All validated images are re-encoded with `sharp` to strip EXIF, GPS coordinates, camera make/model, IPTC, XMP, and ICC metadata.
   - Images reside in a private Supabase Storage bucket (`wall-photos`, `public = false`) and are served exclusively via short-lived (15-minute) signed URLs.
6. **Zero Committed Secrets & Search Engine Exclusion**:
   - Privileged secrets (`SUPABASE_SERVICE_ROLE_KEY`, `PIN_COOKIE_SECRET`, `CRON_SECRET`, `TURNSTILE_SECRET_KEY`) remain strictly server-only and are never committed to version control or imported in client bundles.
   - Personal walls (`/w/*`), reveals (`/reveal/*`), dashboards (`/dashboard`), creation flows (`/create`), auth (`/auth`), and APIs (`/api/*`) emit `noindex, nofollow` and are disallowed in `robots.txt`.
