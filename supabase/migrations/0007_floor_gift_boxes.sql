-- Yearwoven migration 0007: 6 brand-new wrapped under-scene floor gift box assets
-- (Ruby Ribbon Box, Emerald Pine Box, Blush Polka Box, Starlight Night Box,
-- Golden Stripe Box, and Lilac Hatbox Gift) placed beneath the Wish Tree, Cozy Fairy Wall,
-- and Cozy Gift House (32 all-free charms & presents total).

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
      'crimson-gift-box',
      'emerald-gift-box',
      'blush-gift-box',
      'starlight-gift-box',
      'honey-gift-box',
      'lavender-gift-box',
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
