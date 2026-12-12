-- DEVELOPMENT-ONLY FICTIONAL SEED DATA FOR YEARWOVEN
-- Do NOT run this file against a production database.
-- All names, messages, and slugs below are entirely fictional examples for local development.

DO $$
DECLARE
  v_creator_id UUID := '11111111-1111-4111-8111-111111111111';
  v_wall_alex UUID := '22222222-2222-4222-8222-222222222221';
  v_wall_sam UUID := '22222222-2222-4222-8222-222222222222';
  v_wall_jordan UUID := '22222222-2222-4222-8222-222222222223';
BEGIN
  -- 1. Fictional local development creator in auth.users
  INSERT INTO auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  )
  VALUES (
    v_creator_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'dev-creator@example.invalid',
    crypt('local-dev-only-not-for-prod', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Clara Bennett"}'::jsonb,
    now(),
    now()
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, display_name)
  VALUES (v_creator_id, 'Clara Bennett')
  ON CONFLICT (id) DO UPDATE SET display_name = EXCLUDED.display_name;

  -- 2. Three completely separate fictional walls (3-wall gift set example)
  INSERT INTO public.walls (
    id,
    creator_id,
    recipient_display_name,
    title,
    relationship_note,
    campaign_year,
    theme_key,
    layout_key,
    cover_key,
    topper_key,
    prompt_memory,
    prompt_wish,
    random_slug,
    visibility_mode,
    approval_mode,
    allow_photos,
    allow_anonymous,
    reveal_at,
    status
  )
  VALUES
    (
      v_wall_alex,
      v_creator_id,
      'Alex Rivera',
      'Moments from 2026 for Alex',
      'We met at the community bookshop in March and ended up trading coffee recs all year.',
      2026,
      'warm-paper',
      'wish_tree',
      'woven-ribbon',
      'ribbon-bow',
      'A moment from 2026 I still remember',
      'One thing I hope 2027 brings you',
      'dev-alex-k8m2p9q4r7t1v6x3y5z0w8n2',
      'gifts_only',
      'immediate',
      true,
      true,
      NULL,
      'active'
    ),
    (
      v_wall_sam,
      v_creator_id,
      'Sam Okafor',
      'A cozy fairy wall for Sam',
      'Our Saturday trail group and evening potluck crew.',
      2026,
      'coral-dusk',
      'memory_wall',
      'lantern-garland',
      'star',
      'What is a 2026 afternoon with Sam that stayed with you?',
      'A gentle wish for Sam in 2027',
      'dev-sam-b4c7d9f2g5h8j1k6m3n0p7q4',
      'link_can_view',
      'creator_approval',
      true,
      true,
      NULL,
      'active'
    ),
    (
      v_wall_jordan,
      v_creator_id,
      'Jordan Patel',
      'Cozy gift house for Jordan',
      'Met during the autumn design sprint and kept building side projects together.',
      2026,
      'midnight-lantern',
      'constellation',
      'night-constellation',
      'snow-globe',
      'One moment from 2026 when Jordan brightened the room',
      'One adventure or calm joy you wish for Jordan in 2027',
      'dev-jordan-r6s9t2v5w8x1y4z7a0c3e6',
      'recipient_reveal',
      'immediate',
      true,
      false,
      '2027-01-01T00:00:00Z',
      'active'
    )
  ON CONFLICT (id) DO NOTHING;

  -- 3. Contributions for Wall 1 (Alex Rivera - gifts_only secret-note wall)
  INSERT INTO public.contributions (
    id,
    wall_id,
    display_name,
    is_anonymous,
    contribution_type,
    memory_text,
    wish_text,
    shared_plan_text,
    open_when_prompt,
    open_when_text,
    open_when_reveal_at,
    memory_month,
    memory_date_label,
    ornament_variant,
    message_font,
    paper_style,
    moderation_status
  )
  VALUES
    (
      '33333333-3333-4333-8333-333333333301',
      v_wall_alex,
      'Priya',
      false,
      'both',
      'Sitting under the awning during that sudden April downpour with two lukewarm espressos, laughing as we rescued every paperback from the sidewalk cart.',
      'May 2027 bring you unhurried mornings, good chapters, and a studio desk with afternoon sunlight.',
      'Take the ferry to the island bakery on a crisp Saturday morning.',
      NULL,
      NULL,
      NULL,
      4,
      'Mid-April rainstorm',
      'crystal-bunny',
      'handwritten',
      'strawberry-polka',
      'published'
    ),
    (
      '33333333-3333-4333-8333-333333333302',
      v_wall_alex,
      'Devon',
      false,
      'open_when',
      'Your calm pep talk right before my July presentation turned nerves into genuine excitement.',
      'Wishing you bold creative leaps and people who match the generosity you give away effortlessly.',
      NULL,
      'Open when you doubt whether your work matters',
      'Remember that ordinary Tuesday in July when ten minutes of your honest encouragement changed someone else''s whole month. You leave every room steadier than you found it.',
      '2026-12-01T00:00:00Z',
      7,
      'Late July',
      'golden-heart',
      'diary',
      'cream-lined',
      'published'
    ),
    (
      '33333333-3333-4333-8333-333333333303',
      v_wall_alex,
      NULL,
      true,
      'open_when',
      'Listening to records on the porch in October while the maple leaves drifted onto the steps.',
      'I hope 2027 feels light on your shoulders.',
      'Host a slow soup-and-board-games evening in February.',
      'Open on the first rainy Sunday of spring 2027',
      'If the rain is tapping on the glass right now, brew a pot of ginger tea and take the afternoon completely off. You earned a quiet day.',
      '2027-04-01T00:00:00Z',
      10,
      'October porch night',
      'velvet-choco-box',
      'storybook',
      'peach-gingham',
      'published'
    ),
    (
      '33333333-3333-4333-8333-333333333307',
      v_wall_alex,
      'Maya',
      false,
      'both',
      'Splitting dark chocolate bars after the late November craft market when we could barely feel our fingers.',
      'May 2027 bring you sweet surprises and cozy evenings with your favorite people.',
      'Try the neighborhood patisserie together next spring.',
      NULL,
      NULL,
      NULL,
      11,
      'Late November market',
      'strawberry-choco',
      'rounded',
      'strawberry-polka',
      'published'
    )
  ON CONFLICT (id) DO NOTHING;

  -- 4. Contributions for Wall 2 (Sam Okafor - includes published and pending items for moderation testing)
  INSERT INTO public.contributions (
    id,
    wall_id,
    display_name,
    is_anonymous,
    contribution_type,
    memory_text,
    wish_text,
    shared_plan_text,
    memory_month,
    memory_date_label,
    ornament_variant,
    message_font,
    paper_style,
    moderation_status
  )
  VALUES
    (
      '33333333-3333-4333-8333-333333333304',
      v_wall_sam,
      'Hannah',
      false,
      'both',
      'Watching the sunrise from the ridge trail in June after we nearly missed the trailhead turnoff.',
      'Here is to clear trails, warm thermoses, and a year of steady joy in 2027.',
      'Hike the coastal loop before the wildflowers fade.',
      6,
      'June solstice hike',
      'hot-cocoa',
      'rounded',
      'mint-grid',
      'published'
    ),
    (
      '33333333-3333-4333-8333-333333333305',
      v_wall_sam,
      'Mateo',
      false,
      'both',
      'Your rosemary focaccia at the September potluck disappeared in four minutes flat.',
      'Wishing you an abundant kitchen and long tables filled with laughter.',
      'Trade sourdough starters and bake together in January.',
      9,
      'September potluck',
      'plush-teddy',
      'neat',
      'cream-lined',
      'pending'
    )
  ON CONFLICT (id) DO NOTHING;

  -- 5. Contributions for Wall 3 (Jordan Patel - recipient_reveal wall)
  INSERT INTO public.contributions (
    id,
    wall_id,
    display_name,
    is_anonymous,
    contribution_type,
    memory_text,
    wish_text,
    shared_plan_text,
    memory_month,
    memory_date_label,
    ornament_variant,
    message_font,
    paper_style,
    moderation_status
  )
  VALUES
    (
      '33333333-3333-4333-8333-333333333306',
      v_wall_jordan,
      'Nadia',
      false,
      'both',
      'Sketching wireframes on diner napkins in November and realizing at midnight we had solved the hardest navigation problem.',
      'May 2027 give you space to build the projects you care most about, without rushing.',
      'Visit the printmaking museum together next spring.',
      11,
      'November design sprint',
      'sparkle-bear',
      'handwritten',
      'starry-night',
      'published'
    )
  ON CONFLICT (id) DO NOTHING;

  -- 6. Sample hashed recipient reveal invite for Jordan's wall
  -- Plaintext token for local dev only: "dev-reveal-jordan-2026-keepsake-token"
  INSERT INTO public.wall_invites (
    id,
    wall_id,
    token_hash,
    role
  )
  VALUES (
    '44444444-4444-4444-8444-444444444401',
    v_wall_jordan,
    encode(digest('dev-reveal-jordan-2026-keepsake-token', 'sha256'), 'hex'),
    'recipient_reveal'
  )
  ON CONFLICT (id) DO NOTHING;
END $$;
