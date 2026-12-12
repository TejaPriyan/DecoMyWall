-- Yearwoven migration 0003: Secret-gift mode (gifts_only), cute toppers, 20 hanging charms,
-- message fonts, and stationery paper styles.

-- 1. Update walls.visibility_mode to include 'gifts_only' as the new default
ALTER TABLE public.walls
  DROP CONSTRAINT IF EXISTS walls_visibility_mode_check;

ALTER TABLE public.walls
  ALTER COLUMN visibility_mode SET DEFAULT 'gifts_only',
  ADD CONSTRAINT walls_visibility_mode_check CHECK (
    visibility_mode IN ('gifts_only', 'link_can_view', 'creator_only', 'recipient_reveal')
  );

-- 2. Add walls.topper_key for cute tree, fairy-wall, and starry-window toppers
ALTER TABLE public.walls
  ADD COLUMN IF NOT EXISTS topper_key TEXT NOT NULL DEFAULT 'star';

ALTER TABLE public.walls
  DROP CONSTRAINT IF EXISTS walls_topper_key_check;

ALTER TABLE public.walls
  ADD CONSTRAINT walls_topper_key_check CHECK (
    topper_key IN ('star', 'ribbon-bow', 'crescent', 'crown', 'sparkle-heart')
  );

-- 3. Expand contributions.ornament_variant to all 20 cute hanging charms
ALTER TABLE public.contributions
  DROP CONSTRAINT IF EXISTS contributions_ornament_variant_check;

ALTER TABLE public.contributions
  ALTER COLUMN ornament_variant SET DEFAULT 'ribbon-gift-box',
  ADD CONSTRAINT contributions_ornament_variant_check CHECK (
    ornament_variant IN (
      'strawberry-choco',
      'truffle-box',
      'matcha-choco',
      'chocolate-bonbon',
      'strawberry-cupcake',
      'hot-cocoa',
      'caramel-macaron',
      'candy-lollipop',
      'ribbon-gift-box',
      'plush-teddy',
      'snowglobe',
      'knitted-mitten',
      'love-letter',
      'mini-polaroid',
      'lantern',
      'crescent',
      'folded-note',
      'star-charm',
      'botanical-leaf',
      'woven-medallion'
    )
  );

-- 4. Add contributions.message_font (5 cute note fonts)
ALTER TABLE public.contributions
  ADD COLUMN IF NOT EXISTS message_font TEXT NOT NULL DEFAULT 'handwritten';

ALTER TABLE public.contributions
  DROP CONSTRAINT IF EXISTS contributions_message_font_check;

ALTER TABLE public.contributions
  ADD CONSTRAINT contributions_message_font_check CHECK (
    message_font IN ('handwritten', 'rounded', 'diary', 'storybook', 'neat')
  );

-- 5. Add contributions.paper_style (5 stationery paper themes)
ALTER TABLE public.contributions
  ADD COLUMN IF NOT EXISTS paper_style TEXT NOT NULL DEFAULT 'cream-lined';

ALTER TABLE public.contributions
  DROP CONSTRAINT IF EXISTS contributions_paper_style_check;

ALTER TABLE public.contributions
  ADD CONSTRAINT contributions_paper_style_check CHECK (
    paper_style IN (
      'cream-lined',
      'strawberry-polka',
      'mint-grid',
      'starry-night',
      'peach-gingham'
    )
  );
