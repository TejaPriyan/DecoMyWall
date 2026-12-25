-- Migration 0008: Allow wall creators to hide sender names from other visitors
-- When enabled, visitors see every gift labeled "Secret" on the 3D/2D wall,
-- while the wall creator continues to see the real sender name of every gift.

alter table public.walls
  add column if not exists hide_sender_names_from_visitors boolean not null default false;
