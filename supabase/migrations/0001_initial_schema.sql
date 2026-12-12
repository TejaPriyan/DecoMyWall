-- Yearwoven initial PostgreSQL schema
-- "The moments we made in 2026, the wishes we carry into 2027."
-- Strictly wall-scoped, privacy-preserving relational model.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. Creator profiles (linked 1:1 with Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT CHECK (display_name IS NULL OR char_length(display_name) <= 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Automatically provision a profile row whenever a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'display_name', '')), '')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 2. Walls (one isolated wall per recipient)
CREATE TABLE IF NOT EXISTS public.walls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_display_name TEXT NOT NULL CHECK (char_length(trim(recipient_display_name)) BETWEEN 1 AND 80),
  title TEXT CHECK (title IS NULL OR char_length(trim(title)) BETWEEN 1 AND 140),
  relationship_note TEXT CHECK (relationship_note IS NULL OR char_length(relationship_note) <= 500),
  campaign_year SMALLINT NOT NULL DEFAULT 2026 CHECK (campaign_year BETWEEN 2000 AND 2100),
  theme_key TEXT NOT NULL DEFAULT 'warm-paper' CHECK (
    theme_key IN ('warm-paper', 'midnight-lantern', 'botanical-pine', 'coral-dusk', 'lavender-twilight')
  ),
  layout_key TEXT NOT NULL DEFAULT 'memory_wall' CHECK (
    layout_key IN ('memory_wall', 'wish_tree', 'constellation')
  ),
  cover_key TEXT NOT NULL DEFAULT 'woven-ribbon' CHECK (
    cover_key IN ('woven-ribbon', 'lantern-garland', 'night-constellation', 'pressed-leaves')
  ),
  prompt_memory TEXT DEFAULT 'A moment from 2026 I still remember' CHECK (prompt_memory IS NULL OR char_length(prompt_memory) <= 240),
  prompt_wish TEXT DEFAULT 'One thing I hope 2027 brings you' CHECK (prompt_wish IS NULL OR char_length(prompt_wish) <= 240),
  random_slug TEXT NOT NULL UNIQUE CHECK (char_length(random_slug) BETWEEN 16 AND 128),
  visibility_mode TEXT NOT NULL DEFAULT 'link_can_view' CHECK (
    visibility_mode IN ('link_can_view', 'creator_only', 'recipient_reveal')
  ),
  approval_mode TEXT NOT NULL DEFAULT 'immediate' CHECK (
    approval_mode IN ('immediate', 'creator_approval')
  ),
  allow_photos BOOLEAN NOT NULL DEFAULT true,
  allow_anonymous BOOLEAN NOT NULL DEFAULT true,
  pin_hash TEXT,
  pin_salt TEXT,
  reveal_at TIMESTAMPTZ,
  submissions_close_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT walls_pin_pair_check CHECK (
    (pin_hash IS NULL AND pin_salt IS NULL) OR (pin_hash IS NOT NULL AND pin_salt IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_walls_creator_id ON public.walls (creator_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_walls_random_slug ON public.walls (random_slug);
CREATE INDEX IF NOT EXISTS idx_walls_status ON public.walls (status);

DROP TRIGGER IF EXISTS trg_walls_updated_at ON public.walls;
CREATE TRIGGER trg_walls_updated_at
  BEFORE UPDATE ON public.walls
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Contributions (memories, wishes, tiny plans, and Open-When notes scoped to one wall)
CREATE TABLE IF NOT EXISTS public.contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wall_id UUID NOT NULL REFERENCES public.walls(id) ON DELETE CASCADE,
  contributor_profile_id UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  display_name TEXT CHECK (display_name IS NULL OR char_length(display_name) <= 80),
  is_anonymous BOOLEAN NOT NULL DEFAULT false,
  contribution_type TEXT NOT NULL DEFAULT 'both' CHECK (
    contribution_type IN ('memory', 'wish', 'both', 'open_when', 'plan')
  ),
  memory_text TEXT CHECK (memory_text IS NULL OR char_length(memory_text) <= 2000),
  wish_text TEXT CHECK (wish_text IS NULL OR char_length(wish_text) <= 2000),
  shared_plan_text TEXT CHECK (shared_plan_text IS NULL OR char_length(shared_plan_text) <= 600),
  open_when_prompt TEXT CHECK (open_when_prompt IS NULL OR char_length(open_when_prompt) <= 200),
  open_when_text TEXT CHECK (open_when_text IS NULL OR char_length(open_when_text) <= 2000),
  open_when_reveal_at TIMESTAMPTZ,
  memory_month SMALLINT CHECK (memory_month IS NULL OR memory_month BETWEEN 1 AND 12),
  memory_date_label TEXT CHECK (memory_date_label IS NULL OR char_length(memory_date_label) <= 60),
  ornament_variant TEXT NOT NULL DEFAULT 'lantern' CHECK (
    ornament_variant IN ('lantern', 'crescent', 'folded-note', 'star-charm', 'botanical-leaf', 'woven-medallion')
  ),
  moderation_status TEXT NOT NULL DEFAULT 'published' CHECK (
    moderation_status IN ('published', 'pending', 'hidden', 'removed')
  ),
  scheduled_reveal_at TIMESTAMPTZ,
  guest_edit_token_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT contributions_id_wall_unique UNIQUE (id, wall_id),
  CONSTRAINT contributions_has_content_check CHECK (
    coalesce(char_length(trim(memory_text)), 0) > 0
    OR coalesce(char_length(trim(wish_text)), 0) > 0
    OR coalesce(char_length(trim(shared_plan_text)), 0) > 0
    OR coalesce(char_length(trim(open_when_text)), 0) > 0
  )
);

CREATE INDEX IF NOT EXISTS idx_contributions_wall_status_created
  ON public.contributions (wall_id, moderation_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contributions_wall_month
  ON public.contributions (wall_id, memory_month)
  WHERE memory_month IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_contributions_wall_open_when
  ON public.contributions (wall_id, open_when_reveal_at)
  WHERE open_when_text IS NOT NULL;

DROP TRIGGER IF EXISTS trg_contributions_updated_at ON public.contributions;
CREATE TRIGGER trg_contributions_updated_at
  BEFORE UPDATE ON public.contributions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. Contribution media (strictly private storage paths, max 3 per contribution, <= 5 MB)
CREATE TABLE IF NOT EXISTS public.contribution_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contribution_id UUID NOT NULL REFERENCES public.contributions(id) ON DELETE CASCADE,
  wall_id UUID NOT NULL REFERENCES public.walls(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL UNIQUE,
  thumb_storage_path TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
  file_size INTEGER NOT NULL CHECK (file_size BETWEEN 1 AND 5242880),
  width INTEGER NOT NULL CHECK (width BETWEEN 1 AND 10000),
  height INTEGER NOT NULL CHECK (height BETWEEN 1 AND 10000),
  alt_text TEXT NOT NULL DEFAULT '' CHECK (char_length(alt_text) <= 300),
  sort_order SMALLINT NOT NULL DEFAULT 0 CHECK (sort_order BETWEEN 0 AND 2),
  status TEXT NOT NULL DEFAULT 'attached' CHECK (status IN ('attached', 'orphaned')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_media_contribution_same_wall
    FOREIGN KEY (contribution_id, wall_id)
    REFERENCES public.contributions (id, wall_id)
    ON DELETE CASCADE,
  CONSTRAINT contribution_media_order_unique UNIQUE (contribution_id, sort_order)
);

CREATE INDEX IF NOT EXISTS idx_contribution_media_wall_id ON public.contribution_media (wall_id);
CREATE INDEX IF NOT EXISTS idx_contribution_media_contribution_id ON public.contribution_media (contribution_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_contribution_media_orphaned
  ON public.contribution_media (status, created_at)
  WHERE status = 'orphaned';

-- 5. Wall invite tokens (recipient reveal links and revocable contributor links; stored hashed)
CREATE TABLE IF NOT EXISTS public.wall_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wall_id UUID NOT NULL REFERENCES public.walls(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('contributor', 'recipient_reveal')),
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wall_invites_wall_role ON public.wall_invites (wall_id, role);
CREATE INDEX IF NOT EXISTS idx_wall_invites_token_hash ON public.wall_invites (token_hash);

-- 6. Reports (abuse/moderation flags scoped strictly to the contribution's wall)
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wall_id UUID NOT NULL REFERENCES public.walls(id) ON DELETE CASCADE,
  contribution_id UUID NOT NULL REFERENCES public.contributions(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) BETWEEN 1 AND 120),
  details TEXT CHECK (details IS NULL OR char_length(details) <= 1000),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'dismissed', 'actioned')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_reports_contribution_same_wall
    FOREIGN KEY (contribution_id, wall_id)
    REFERENCES public.contributions (id, wall_id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_reports_wall_status ON public.reports (wall_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_contribution_id ON public.reports (contribution_id);

-- 7. Rate-limit buckets (server-only sliding/fixed window counters)
CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1 CHECK (count >= 0),
  window_start TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_buckets_window_start
  ON public.rate_limit_buckets (window_start);

-- Atomic server-side rate-limit increment helper (invoked by service_role)
CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_key TEXT,
  p_limit INTEGER,
  p_window_ms BIGINT
)
RETURNS TABLE (
  allowed BOOLEAN,
  current_count INTEGER,
  reset_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_window INTERVAL := (p_window_ms || ' milliseconds')::INTERVAL;
  v_row public.rate_limit_buckets%ROWTYPE;
BEGIN
  INSERT INTO public.rate_limit_buckets (key, count, window_start)
  VALUES (p_key, 1, v_now)
  ON CONFLICT (key) DO UPDATE
    SET
      count = CASE
        WHEN public.rate_limit_buckets.window_start + v_window <= v_now THEN 1
        ELSE public.rate_limit_buckets.count + 1
      END,
      window_start = CASE
        WHEN public.rate_limit_buckets.window_start + v_window <= v_now THEN v_now
        ELSE public.rate_limit_buckets.window_start
      END
  RETURNING * INTO v_row;

  RETURN QUERY
  SELECT
    (v_row.count <= p_limit) AS allowed,
    v_row.count AS current_count,
    (v_row.window_start + v_window) AS reset_at;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, BIGINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, BIGINT) TO service_role;
