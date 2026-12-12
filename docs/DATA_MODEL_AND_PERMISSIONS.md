# Yearwoven Data Model, Permissions, and Security Architecture

This document describes the PostgreSQL schema, Row Level Security (RLS) model, guest access flow, media processing pipeline, and deletion lifecycle for **Yearwoven** ("The moments we made in 2026, the wishes we carry into 2027.").

---

## 1. Core Privacy and Isolation Principles

1. **Per-Wall Isolation**: Every memory wall is an independent record with its own UUID primary key (`walls.id`) and its own high-entropy unguessable `random_slug` (192-bit cryptographic randomness, 32-character base64url string). Creating a 3-wall gift set creates 3 completely separate `walls` rows with 3 distinct `random_slug` values. Every query for contributions, media, invites, and reports is strictly scoped to a server-verified `wall_id`.
2. **No Global Feed and No Search Indexing**: Yearwoven has no public directory of walls. Personal wall routes (`/w/*`) and surprise reveal routes (`/reveal/*`) emit `noindex, nofollow` metadata and are disallowed in `robots.txt` and excluded from `sitemap.xml`.
3. **Secret-Gift Mode (`gifts_only`) and Unlisted Link Honesty**: Newly created walls default to `visibility_mode = 'gifts_only'`, where visitors with the unlisted link can admire all hanging gift charms and sender labels on the tree/wall while all secret message text, wishes, tiny plans, Open-When notes, and photos remain strictly redacted server-side (`is_sealed: true`) for the wall owner (and unlocked recipient reveal links) only. Walls switched to `link_can_view` allow anyone holding the unlisted link to read published contributions unless PIN protection or a future Surprise Reveal date restricts access.
4. **Minimal Data Collection and Multi-Method Owner Auth**: Wall creators/owners sign in via Supabase Auth using any of four supported methods: Instant Guest (`signInAnonymously`, upgradable later to Google or Email & Password via `linkIdentity` / `updateUser`), Google OAuth, Email & Password, or Email Magic Link. All callback redirects (`code` PKCE exchange and `token_hash` OTP verification) flow through `/api/auth/callback` with open-redirect validation (`resolveSafeNextPath`). Recipients never need an account, email address, or phone number; walls store only a `recipient_display_name`. Guest contributors can post without creating an account.
5. **Strict DTO Redaction**: Public and guest API responses never include `creator_id`, creator emails, `pin_hash`, `pin_salt`, `guest_edit_token_hash`, or raw private `storage_path` / `thumb_storage_path` values.
6. **No Client-Side Persistence Spoofing**: All application data is stored in Supabase PostgreSQL and private Supabase Storage. Browser `localStorage` is used solely for harmless UI preferences (such as reduced-motion toggle) or optional unsent form drafts.

---

## 2. Database Schema (`0001_initial_schema.sql`, `0003_cute_gifts_and_fonts.sql`, and `0004_shining_gifts_and_house.sql`)

All tables use UUID primary keys (except `rate_limit_buckets`, which uses a text key), foreign keys with explicit cascade rules, `CHECK` constraints for domain integrity, and `updated_at` triggers where applicable.

### 2.1 `profiles`

Stores creator profile metadata linked 1:1 to `auth.users`. Automatically populated by the `handle_new_user()` trigger on `auth.users` insert.

| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | PK, FK -> `auth.users(id)` `ON DELETE CASCADE` |
| `display_name` | `text` | Optional creator display name |
| `created_at` | `timestamptz` | Default `now()`, NOT NULL |
| `updated_at` | `timestamptz` | Default `now()`, NOT NULL, maintained by trigger |

### 2.2 `walls`

Represents a single recipient's memory and wish wall.

| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `creator_id` | `uuid` | NOT NULL, FK -> `profiles(id)` `ON DELETE CASCADE` |
| `recipient_display_name` | `text` | NOT NULL (display name only; never email or phone) |
| `title` | `text` | NOT NULL, `CHECK (char_length(trim(title)) BETWEEN 1 AND 140)` (defaults to generated recipient title when omitted) |
| `relationship_note` | `text` | Optional short description of how people know the recipient (max 500 chars) |
| `campaign_year` | `smallint` | NOT NULL, default `2026`, `CHECK (campaign_year BETWEEN 2000 AND 2100)` |
| `theme_key` | `text` | NOT NULL (`warm-paper`, `midnight-lantern`, `botanical-pine`, `coral-dusk`, `lavender-twilight`) |
| `layout_key` | `text` | NOT NULL (`memory_wall` Cozy Fairy Wall, `wish_tree` 2026 Wish Tree, `constellation` Cozy Gift House) |
| `cover_key` | `text` | NOT NULL (`woven-ribbon`, `lantern-garland`, `night-constellation`, `pressed-leaves`) |
| `topper_key` | `text` | NOT NULL, default `'star'` (6 free toppers: `star`, `ribbon-bow`, `crescent`, `crown`, `sparkle-heart`, `snow-globe`) — added in `0003` and expanded in `0004` |
| `prompt_memory` | `text` | NOT NULL, customizable prompt for 2026 memories (default `"A moment from 2026 I still remember"`) |
| `prompt_wish` | `text` | NOT NULL, customizable prompt for 2027 wishes (default `"One thing I hope 2027 brings you"`) |
| `random_slug` | `text` | UNIQUE NOT NULL (32-char base64url, 24 crypto random bytes; `CHECK (char_length(random_slug) BETWEEN 16 AND 128)`) |
| `visibility_mode` | `text` | NOT NULL, default `'gifts_only'`, `CHECK (visibility_mode IN ('gifts_only', 'link_can_view', 'creator_only', 'recipient_reveal'))` |
| `approval_mode` | `text` | NOT NULL, `CHECK (approval_mode IN ('immediate', 'creator_approval'))` |
| `allow_photos` | `boolean` | NOT NULL, default `true` |
| `allow_anonymous` | `boolean` | NOT NULL, default `true` |
| `pin_hash` | `text` | Nullable `scrypt` hash of optional wall PIN |
| `pin_salt` | `text` | Nullable per-wall cryptographic salt for PIN hashing |
| `reveal_at` | `timestamptz` | Nullable timestamp for Surprise Reveal unlocking |
| `submissions_close_at` | `timestamptz` | Nullable automatic submission cutoff timestamp |
| `status` | `text` | NOT NULL, `CHECK (status IN ('active', 'closed', 'archived'))` |
| `created_at` | `timestamptz` | Default `now()`, NOT NULL |
| `updated_at` | `timestamptz` | Default `now()`, NOT NULL, maintained by trigger |

### 2.3 `contributions`

Stores individual memories, wishes, tiny plans, and Open-When notes belonging to a single wall.

| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `wall_id` | `uuid` | NOT NULL, FK -> `walls(id)` `ON DELETE CASCADE` |
| `contributor_profile_id` | `uuid` | Nullable, FK -> `profiles(id)` `ON DELETE SET NULL` |
| `display_name` | `text` | Nullable contributor name (omitted or masked when `is_anonymous = true`) |
| `is_anonymous` | `boolean` | NOT NULL, default `false` |
| `contribution_type` | `text` | NOT NULL, `CHECK (contribution_type IN ('memory', 'wish', 'both', 'open_when', 'plan'))` |
| `memory_text` | `text` | Sanitized plain text for 2026 memory |
| `wish_text` | `text` | Sanitized plain text for 2027 wish |
| `shared_plan_text` | `text` | Sanitized plain text for a 2027 tiny plan |
| `open_when_prompt` | `text` | Prompt shown even while an Open-When note is locked |
| `open_when_text` | `text` | Secret note body; redacted in guest responses until `open_when_reveal_at` passes |
| `open_when_reveal_at` | `timestamptz` | Nullable unlock timestamp for Open-When notes |
| `memory_month` | `integer` | Nullable, `CHECK (memory_month BETWEEN 1 AND 12)` |
| `memory_date_label` | `text` | Optional approximate date label (e.g., "Late August") |
| `ornament_variant` | `text` | NOT NULL, default `'ribbon-gift-box'`; 26 all-free hanging charm keys across Shining (`crystal-bunny`, `sparkle-bear`, `golden-heart`, `shooting-star`, `fairy-jar`, `velvet-choco-box`), Sweets (`strawberry-choco`, `truffle-box`, `matcha-choco`, `chocolate-bonbon`, `strawberry-cupcake`, `hot-cocoa`, `caramel-macaron`, `candy-lollipop`), Gifts (`ribbon-gift-box`, `plush-teddy`, `snowglobe`, `knitted-mitten`), Keepsakes (`love-letter`, `mini-polaroid`, `folded-note`, `botanical-leaf`, `woven-medallion`), and Lights (`lantern`, `crescent`, `star-charm`) — expanded in `0004_shining_gifts_and_house.sql` |
| `message_font` | `text` | NOT NULL, default `'handwritten'` (`handwritten`, `rounded`, `diary`, `storybook`, `neat`) — added in `0003_cute_gifts_and_fonts.sql` |
| `paper_style` | `text` | NOT NULL, default `'cream-lined'` (`cream-lined`, `strawberry-polka`, `mint-grid`, `starry-night`, `peach-gingham`) — added in `0003_cute_gifts_and_fonts.sql` |
| `moderation_status` | `text` | NOT NULL, `CHECK (moderation_status IN ('published', 'pending', 'hidden', 'removed'))` |
| `scheduled_reveal_at` | `timestamptz` | Optional per-contribution reveal gate |
| `guest_edit_token_hash` | `text` | Optional hashed edit token; never returned to clients |
| `created_at` | `timestamptz` | Default `now()`, NOT NULL |
| `updated_at` | `timestamptz` | Default `now()`, NOT NULL, maintained by trigger |

A composite unique constraint `UNIQUE (id, wall_id)` on `contributions` enables database-enforced same-wall composite foreign keys (`fk_media_contribution_same_wall` on `contribution_media` and `fk_reports_contribution_same_wall` on `reports`), preventing cross-wall media or report links even at the PostgreSQL schema level.

### 2.4 `contribution_media`

Tracks processed, EXIF-stripped display and thumbnail photos stored in the private `wall-photos` bucket.

| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `contribution_id` | `uuid` | NOT NULL, FK -> `contributions(id)` `ON DELETE CASCADE` |
| `wall_id` | `uuid` | NOT NULL, FK -> `walls(id)` `ON DELETE CASCADE` |
| `storage_path` | `text` | NOT NULL; private object key `walls/{wallId}/{contributionId}/{uuid}-display.{ext}` |
| `thumb_storage_path` | `text` | NOT NULL; private object key `walls/{wallId}/{contributionId}/{uuid}-thumb.{ext}` |
| `mime_type` | `text` | NOT NULL, `CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp'))` |
| `file_size` | `integer` | NOT NULL, `CHECK (file_size >= 1 AND file_size <= 5242880)` (max 5 MB) |
| `width` | `integer` | Processed display image width in pixels |
| `height` | `integer` | Processed display image height in pixels |
| `alt_text` | `text` | Accessible image description supplied by contributor |
| `sort_order` | `integer` | NOT NULL, `CHECK (sort_order BETWEEN 0 AND 2)` (max 3 photos per contribution) |
| `status` | `text` | NOT NULL, `CHECK (status IN ('attached', 'orphaned'))`, default `'attached'` |
| `created_at` | `timestamptz` | Default `now()`, NOT NULL |

### 2.5 `wall_invites`

Stores hashed invite tokens for dedicated Surprise Reveal links (`/reveal/[token]`) and revocable contributor invites.

| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `wall_id` | `uuid` | NOT NULL, FK -> `walls(id)` `ON DELETE CASCADE` |
| `token_hash` | `text` | UNIQUE NOT NULL (SHA-256 hash of raw invite token; plaintext is shown once on creation) |
| `role` | `text` | NOT NULL, `CHECK (role IN ('contributor', 'recipient_reveal'))` |
| `expires_at` | `timestamptz` | Optional expiration time |
| `revoked_at` | `timestamptz` | Set when creator revokes the link |
| `created_at` | `timestamptz` | Default `now()`, NOT NULL |

### 2.6 `reports`

Tracks guest reports of inappropriate or unwanted contributions for creator review.

| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `uuid` | PK, default `gen_random_uuid()` |
| `wall_id` | `uuid` | NOT NULL, FK -> `walls(id)` `ON DELETE CASCADE` |
| `contribution_id` | `uuid` | NOT NULL, FK -> `contributions(id)` `ON DELETE CASCADE` |
| `reason` | `text` | NOT NULL sanitized reason category |
| `details` | `text` | Optional sanitized reporter details |
| `status` | `text` | NOT NULL, `CHECK (status IN ('open', 'reviewed', 'dismissed', 'actioned'))`, default `'open'` |
| `created_at` | `timestamptz` | Default `now()`, NOT NULL |

### 2.7 `rate_limit_buckets`

Persists window rate-limit counters for PIN attempts, guest contributions, and report submissions, updated atomically via the `SECURITY DEFINER` function `public.consume_rate_limit(p_key, p_limit, p_window_ms)` (executable exclusively by `service_role`; revoked from `PUBLIC`, `anon`, and `authenticated`).

| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `key` | `text` | PK (namespaced by action, wall slug/id, and client identifier) |
| `count` | `integer` | NOT NULL |
| `window_start` | `timestamptz` | NOT NULL |

---

## 3. Row Level Security (RLS) and Access Matrix (`0002_rls_and_storage.sql`)

Row Level Security is enabled (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) on **every** application table:
`profiles`, `walls`, `contributions`, `contribution_media`, `wall_invites`, `reports`, and `rate_limit_buckets`.

### Access Rules by Role

| Role | `profiles` | `walls` | `contributions` / `contribution_media` / `wall_invites` / `reports` | `rate_limit_buckets` |
| --- | --- | --- | --- | --- |
| `anon` (browser unauthenticated) | No direct access | No direct access | No direct access | No direct access |
| `authenticated` (creator) | Read/update own row (`id = auth.uid()`) | Full CRUD on own rows (`creator_id = auth.uid()`) | Read/update/delete rows belonging to walls owned by `auth.uid()` | No direct access |
| Server Route (`service_role`) | Account cleanup & server helpers | Validated guest slug/invite lookup, PIN checks, cascade deletion | Validated guest reads (published + revealed only), guest submissions, report creation | Rate-limit reads/writes |

Why `anon` has zero direct database policies:
- Direct anonymous PostgREST queries cannot safely enforce wall PIN cookies, HMAC verification, server-side rate limiting, per-wall `allow_photos`/`allow_anonymous` rules, image magic-byte validation, or selective redaction of locked `open_when_text` fields.
- Instead, all unauthenticated guest reads and writes go exclusively through hardened Next.js server route handlers (`/api/guest/**`), which verify slugs, tokens, PIN cookies, reveal windows, and rate limits before touching the database.

---

## 4. Guest Validation, Reveal Gating, and Authorization Flows

### 4.1 Guest Wall Read (`GET /api/guest/walls/[slug]` and `GET /api/guest/reveal/[token]`)

1. **Lookup**: Resolve the wall strictly by `random_slug` (or by SHA-256 `token_hash` of a non-revoked, non-expired `wall_invites` row for recipient reveal links). Never accept an arbitrary `wall_id` from the client.
2. **Visibility Check and `gifts_only` Secret-Gift Redaction**:
   - If `visibility_mode = 'creator_only'` and the requester is not the authenticated creator (or reveal link holder), deny contribution access (`access: 'creator_only'`, `contributions: []`).
   - If `visibility_mode = 'gifts_only'` (the default):
     - Authenticated wall owners (`isCreator === true`) and holders of a valid, unlocked recipient reveal invite (`isRecipientRevealView && revealed`) receive full unsealed contributions (`is_sealed: false`) with all messages, wishes, tiny plans, unlocked Open-When text, fonts, stationery styles, and signed photo URLs.
     - All other visitors receive `access: 'ok'` with published contributions mapped via `toSealedContributionDTO` (`is_sealed: true`), preserving only the hanging gift charm (`ornament_variant`), sender display label (`"Secret friend"` when anonymous/empty), `message_font`, `paper_style`, and date label while strictly redacting `memory_text`, `wish_text`, `shared_plan_text`, `open_when_prompt`, `open_when_text`, and `open_when_reveal_at` to `null` and returning `media: []` without minting any signed storage URLs.
   - If the wall is archived, return an appropriate unavailable/archived status.
3. **PIN Protection Check**:
   - If `pin_hash` and `pin_salt` are set and the viewer is not the authenticated wall owner, verify the `HttpOnly`, `SameSite=Lax` HMAC-signed cookie scoped to that specific `random_slug` (signed using `PIN_COOKIE_SECRET`).
   - If missing or invalid, return `{ requiresPin: true, wallSummary }` with **zero contributions and zero media**.
4. **Surprise Reveal Gating (`reveal_at`)**:
   - If the wall has a future `reveal_at` (`reveal_at > now()`) and is accessed via the recipient reveal flow (or `visibility_mode = 'recipient_reveal'`), return the locked reveal metadata (`isRevealLocked: true`, `revealAt`, `recipientDisplayName`) with **zero contributions**.
5. **Contribution Filtering and Open-When Redaction**:
   - Fetch only rows where `wall_id = <verified wall id>` AND `moderation_status = 'published'` AND (`scheduled_reveal_at IS NULL OR scheduled_reveal_at <= now()`).
   - Pending, hidden, and removed contributions are never returned to guests.
   - For any Open-When note whose `open_when_reveal_at > now()`, set `isLocked: true` and `openWhenText: null` (preserving `openWhenPrompt` and `openWhenRevealAt` so readers see the envelope without leaking the hidden text).
6. **Signed Media URLs**:
   - Generate short-lived (900-second / 15-minute) signed URLs from the private `wall-photos` bucket only for media attached to the authorized, visible contributions. Strip `storage_path` and `thumb_storage_path` from the response DTO.

### 4.2 Guest Contribution Submission (`POST /api/guest/walls/[slug]/contributions`)

1. Resolve wall by `random_slug`.
2. Verify wall is open: `status === 'active'` and (`submissions_close_at` is null or in the future).
3. If wall is PIN-protected, verify the signed PIN unlock cookie for `random_slug`.
4. Enforce sliding-window rate limit per IP/client and wall.
5. If `TURNSTILE_SECRET_KEY` is configured, verify the submitted Cloudflare Turnstile token before accepting the request.
6. Parse and validate form fields with Zod + plain-text sanitization (`strip <script>`, HTML tags, and control characters).
7. Enforce server-side wall policies:
   - Reject `is_anonymous = true` when `wall.allow_anonymous === false`.
   - Reject photo uploads when `wall.allow_photos === false`.
   - Enforce maximum 3 photos per contribution.
8. Process uploaded images (see Section 6), upload display and thumbnail variants to private storage, and insert `contributions` and `contribution_media` rows. If the database insert fails after upload, immediately roll back (delete) the uploaded storage objects.
9. Set `moderation_status` strictly from `wall.approval_mode`: `'published'` for `'immediate'` or `'pending'` for `'creator_approval'`.
10. Guests cannot edit or delete contributions owned by other guests or access creator moderation routes.

### 4.3 Creator Authorization (`/api/walls/**`, `/api/account`)

1. Every creator endpoint verifies the Supabase SSR auth session via `getAuthenticatedUser()`. Unauthenticated calls return `401 Unauthorized`.
2. Every wall-specific operation checks `wall.creator_id === user.id`. Requests by another authenticated creator (Creator B attempting to access or mutate Creator A's wall) return `403 Forbidden` or `404 Not Found` without leaking wall data.
3. Creators can view all moderation states (`published`, `pending`, `hidden`, `removed`) via `GET /api/walls/[wallId]/contributions`, approve/hide/restore/delete contributions (`PATCH/DELETE /api/walls/[wallId]/contributions/[contributionId]`), update `open_when_reveal_at`, resolve reports (`GET/PATCH /api/walls/[wallId]/reports`), regenerate `random_slug` (immediately invalidating the old link and revoking contributor invites), create/revoke Surprise Reveal invite tokens (`GET/POST/DELETE /api/walls/[wallId]/invites` and `DELETE /api/walls/[wallId]/invites/[inviteId]`), delete individual walls (`DELETE /api/walls/[wallId]`), or delete their entire account (`DELETE /api/account`).

---

## 5. PIN Hashing, Cookie Signing, and Rate Limiting

- **PIN Hashing**: Wall PINs are hashed with Node's `crypto.scryptSync` using a unique random 16-byte salt (`pin_salt`) per wall and compared with `crypto.timingSafeEqual` to prevent timing attacks. Plaintext PINs are never stored or logged.
- **PIN Unlock Cookie**: Upon valid PIN submission to `POST /api/guest/walls/[slug]/verify-pin`, the server issues an `HttpOnly`, `SameSite=Lax` (and `Secure` in production) cookie signed with HMAC-SHA256 using `PIN_COOKIE_SECRET`. The signed payload binds the unlock strictly to the specific `wallSlug` and expiration timestamp, so unlocking Wall A never grants access to Wall B.
- **Rate Limiting**: `POST /api/guest/walls/[slug]/verify-pin`, `POST /api/guest/walls/[slug]/contributions`, and `POST /api/guest/walls/[slug]/report` enforce sliding-window rate limits. Repeated failed PIN attempts return `429 Too Many Requests` with retry timing information.

---

## 6. Private Photo Storage, Validation, EXIF Stripping, and Orphan Cleanup

### 6.1 Private Bucket Configuration

Migration `0002_rls_and_storage.sql` creates the `wall-photos` bucket with:
- `public = false` (no anonymous public URLs)
- `file_size_limit = 5242880` (5 MB)
- `allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']`
- Restrictive `storage.objects` policies preventing public anonymous reads or writes.

Objects are stored under structured per-wall paths:
- Display image: `walls/{wallId}/{contributionId}/{uuid}-display.{ext}`
- Thumbnail image: `walls/{wallId}/{contributionId}/{uuid}-thumb.{ext}`

### 6.2 Server-Side Image Validation and EXIF Stripping (`src/lib/media/process-image.ts`)

Client-side file filters are treated purely as UX convenience. On the server:
1. **Size & Count Limits**: Strictly reject files larger than 5 MB (`5,242,880` bytes), empty buffers, or more than 3 photos per contribution.
2. **Magic-Byte Inspection**: Inspect actual file header bytes (ignoring untrusted filename extensions and HTTP `Content-Type` headers):
   - JPEG: starts with `FF D8 FF`
   - PNG: starts with `89 50 4E 47 0D 0A 1A 0A`
   - WebP: starts with `RIFF` + 4 bytes + `WEBP`
   - Explicitly reject SVG XML payloads (even when disguised with `.jpg` / `image/jpeg`), GIFs, HTML/scripts, executables, and arbitrary binary data.
3. **Re-encoding and Metadata Stripping**: Process each validated buffer with `sharp`:
   - Auto-orient via `.rotate()` so camera orientation is preserved visually.
   - Re-encode without preserving metadata (stripping EXIF camera make/model, GPS coordinates, IPTC, XMP, and embedded thumbnails).
   - Emit a resized display image (max 1600px on longest side) and a thumbnail (max 480px on longest side).

### 6.3 Cascading Deletion and Orphaned Upload Cleanup

- **Contribution Deletion**: Deletes the contribution's display and thumbnail objects from `wall-photos` before/alongside removing the database row.
- **Wall Deletion**: Lists and deletes all storage objects associated with the wall from `wall-photos`, then deletes the `walls` row (which cascades to `contributions`, `contribution_media`, `wall_invites`, and `reports` without affecting any other wall).
- **Account Deletion (`DELETE /api/account`)**: Deletes all storage media across all walls owned by the creator, deletes all owned walls and the creator's `profiles` row, and deletes the user from `auth.users`.
- **Orphaned Upload Cleanup (`POST /api/cron/cleanup-orphans`)**: Protected by the `CRON_SECRET` header. Finds `contribution_media` rows marked `status = 'orphaned'` (or stale unattached objects older than the grace window), deletes the corresponding files from `wall-photos`, and removes the stale database records.
