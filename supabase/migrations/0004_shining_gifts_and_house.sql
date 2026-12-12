-- Yearwoven migration 0004: 26 all-free shining gifts & chocolates and 6th free topper (snow-globe)
-- for Cozy Fairy Wall, 2026 Wish Tree, and Cozy Gift House.

-- 1. Expand walls.topper_key CHECK constraint to include all 6 free toppers
ALTER TABLE public.walls
  DROP CONSTRAINT IF EXISTS walls_topper_key_check;

ALTER TABLE public.walls
  ADD CONSTRAINT walls_topper_key_check CHECK (
    topper_key IN (
      'star',
      'ribbon-bow',
      'crescent',
      'crown',
      'sparkle-heart',
      'snow-globe'
    )
  );

-- 2. Expand contributions.ornament_variant CHECK constraint to all 26 all-free hanging charms
ALTER TABLE public.contributions
  DROP CONSTRAINT IF EXISTS contributions_ornament_variant_check;

ALTER TABLE public.contributions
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
      'woven-medallion',
      'crystal-bunny',
      'sparkle-bear',
      'golden-heart',
      'shooting-star',
      'fairy-jar',
      'velvet-choco-box'
    )
  );
