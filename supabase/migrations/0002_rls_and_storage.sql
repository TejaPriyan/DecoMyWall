-- Yearwoven Row Level Security (RLS) policies and private Storage bucket setup
-- Security invariants:
--   1. RLS is enabled on every public application table.
--   2. The `anon` role has ZERO direct read/write privileges on any table or storage object.
--      All guest access passes through server-side API routes that validate slugs, invite tokens,
--      PIN cookies, reveal schedules, moderation status, and rate limits.
--   3. Authenticated creators can read and write ONLY their own profile, walls, and child rows
--      belonging to walls where `walls.creator_id = auth.uid()`.
--   4. Storage bucket `wall-photos` is strictly PRIVATE (`public = false`) with 5 MB limit and
--      MIME allow-list (`image/jpeg`, `image/png`, `image/webp`). Photos are served exclusively via
--      short-lived signed URLs after wall authorization.

-- ============================================================================
-- Enable Row Level Security on ALL application tables
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.walls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contribution_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wall_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Revoke direct anonymous access across every table
-- ============================================================================
REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.walls FROM anon;
REVOKE ALL ON public.contributions FROM anon;
REVOKE ALL ON public.contribution_media FROM anon;
REVOKE ALL ON public.wall_invites FROM anon;
REVOKE ALL ON public.reports FROM anon;
REVOKE ALL ON public.rate_limit_buckets FROM anon, authenticated;

-- Ensure authenticated users only retain standard table privileges bounded by RLS
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.walls TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contributions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contribution_media TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wall_invites TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.reports TO authenticated;

-- ============================================================================
-- 1. profiles policies (creator owns their own profile row)
-- ============================================================================
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;
CREATE POLICY "profiles_delete_own"
  ON public.profiles
  FOR DELETE
  TO authenticated
  USING (id = auth.uid());

-- ============================================================================
-- 2. walls policies (creator owns only walls where creator_id = auth.uid())
-- ============================================================================
DROP POLICY IF EXISTS "walls_select_own" ON public.walls;
CREATE POLICY "walls_select_own"
  ON public.walls
  FOR SELECT
  TO authenticated
  USING (creator_id = auth.uid());

DROP POLICY IF EXISTS "walls_insert_own" ON public.walls;
CREATE POLICY "walls_insert_own"
  ON public.walls
  FOR INSERT
  TO authenticated
  WITH CHECK (creator_id = auth.uid());

DROP POLICY IF EXISTS "walls_update_own" ON public.walls;
CREATE POLICY "walls_update_own"
  ON public.walls
  FOR UPDATE
  TO authenticated
  USING (creator_id = auth.uid())
  WITH CHECK (creator_id = auth.uid());

DROP POLICY IF EXISTS "walls_delete_own" ON public.walls;
CREATE POLICY "walls_delete_own"
  ON public.walls
  FOR DELETE
  TO authenticated
  USING (creator_id = auth.uid());

-- ============================================================================
-- 3. contributions policies (creator owns contributions belonging to their walls)
-- ============================================================================
DROP POLICY IF EXISTS "contributions_select_creator_walls" ON public.contributions;
CREATE POLICY "contributions_select_creator_walls"
  ON public.contributions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = contributions.wall_id
        AND w.creator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "contributions_insert_creator_walls" ON public.contributions;
CREATE POLICY "contributions_insert_creator_walls"
  ON public.contributions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = contributions.wall_id
        AND w.creator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "contributions_update_creator_walls" ON public.contributions;
CREATE POLICY "contributions_update_creator_walls"
  ON public.contributions
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = contributions.wall_id
        AND w.creator_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = contributions.wall_id
        AND w.creator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "contributions_delete_creator_walls" ON public.contributions;
CREATE POLICY "contributions_delete_creator_walls"
  ON public.contributions
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = contributions.wall_id
        AND w.creator_id = auth.uid()
    )
  );

-- ============================================================================
-- 4. contribution_media policies (creator owns media belonging to their walls)
-- ============================================================================
DROP POLICY IF EXISTS "media_select_creator_walls" ON public.contribution_media;
CREATE POLICY "media_select_creator_walls"
  ON public.contribution_media
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = contribution_media.wall_id
        AND w.creator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "media_insert_creator_walls" ON public.contribution_media;
CREATE POLICY "media_insert_creator_walls"
  ON public.contribution_media
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = contribution_media.wall_id
        AND w.creator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "media_update_creator_walls" ON public.contribution_media;
CREATE POLICY "media_update_creator_walls"
  ON public.contribution_media
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = contribution_media.wall_id
        AND w.creator_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = contribution_media.wall_id
        AND w.creator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "media_delete_creator_walls" ON public.contribution_media;
CREATE POLICY "media_delete_creator_walls"
  ON public.contribution_media
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = contribution_media.wall_id
        AND w.creator_id = auth.uid()
    )
  );

-- ============================================================================
-- 5. wall_invites policies (creator owns invites belonging to their walls)
-- ============================================================================
DROP POLICY IF EXISTS "wall_invites_select_creator_walls" ON public.wall_invites;
CREATE POLICY "wall_invites_select_creator_walls"
  ON public.wall_invites
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = wall_invites.wall_id
        AND w.creator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "wall_invites_insert_creator_walls" ON public.wall_invites;
CREATE POLICY "wall_invites_insert_creator_walls"
  ON public.wall_invites
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = wall_invites.wall_id
        AND w.creator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "wall_invites_update_creator_walls" ON public.wall_invites;
CREATE POLICY "wall_invites_update_creator_walls"
  ON public.wall_invites
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = wall_invites.wall_id
        AND w.creator_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = wall_invites.wall_id
        AND w.creator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "wall_invites_delete_creator_walls" ON public.wall_invites;
CREATE POLICY "wall_invites_delete_creator_walls"
  ON public.wall_invites
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = wall_invites.wall_id
        AND w.creator_id = auth.uid()
    )
  );

-- ============================================================================
-- 6. reports policies (creator can inspect and triage reports for their walls)
--    Guests create reports only through the rate-limited server API route.
-- ============================================================================
DROP POLICY IF EXISTS "reports_select_creator_walls" ON public.reports;
CREATE POLICY "reports_select_creator_walls"
  ON public.reports
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = reports.wall_id
        AND w.creator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "reports_update_creator_walls" ON public.reports;
CREATE POLICY "reports_update_creator_walls"
  ON public.reports
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = reports.wall_id
        AND w.creator_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = reports.wall_id
        AND w.creator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "reports_delete_creator_walls" ON public.reports;
CREATE POLICY "reports_delete_creator_walls"
  ON public.reports
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id = reports.wall_id
        AND w.creator_id = auth.uid()
    )
  );

-- ============================================================================
-- 7. rate_limit_buckets: no policies for anon or authenticated (service_role only)
-- ============================================================================

-- ============================================================================
-- 8. Private Supabase Storage bucket: `wall-photos`
--    Uploads are performed exclusively server-side (service_role) after
--    magic-byte inspection, EXIF stripping, and Sharp re-encoding.
--    Creators may read/delete objects strictly within their own wall prefix:
--      walls/<wall_id>/<contribution_id>/<file>
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'wall-photos',
  'wall-photos',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
  SET
    public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "wall_photos_creator_select" ON storage.objects;
CREATE POLICY "wall_photos_creator_select"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'wall-photos'
    AND (storage.foldername(name))[1] = 'walls'
    AND EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id::text = (storage.foldername(name))[2]
        AND w.creator_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "wall_photos_creator_delete" ON storage.objects;
CREATE POLICY "wall_photos_creator_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'wall-photos'
    AND (storage.foldername(name))[1] = 'walls'
    AND EXISTS (
      SELECT 1
      FROM public.walls w
      WHERE w.id::text = (storage.foldername(name))[2]
        AND w.creator_id = auth.uid()
    )
  );
