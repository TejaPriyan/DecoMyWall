-- 0005_support_requests.sql
-- Adds a private support, complaint, and Guest-wall recovery request table.
-- Strictly server-side writes only (RLS enabled with zero public SELECT policies)
-- so requester emails, wall links, and messages are never exposed to visitors.

create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  issue_type text not null
    check (issue_type in ('recover_wall', 'signin_issue', 'bug_report', 'feedback')),
  wall_slug text check (wall_slug is null or char_length(wall_slug) <= 120),
  wall_url text check (wall_url is null or char_length(wall_url) <= 320),
  contact_email text not null check (char_length(contact_email) between 3 and 160),
  message text not null check (char_length(message) between 1 and 1500),
  requester_user_id uuid references auth.users(id) on delete set null,
  status text not null default 'open'
    check (status in ('open', 'in_progress', 'resolved', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_support_requests_status_created
  on public.support_requests (status, created_at desc);

create index if not exists idx_support_requests_wall_slug
  on public.support_requests (wall_slug)
  where wall_slug is not null;

drop trigger if exists trg_support_requests_updated_at on public.support_requests;
create trigger trg_support_requests_updated_at
  before update on public.support_requests
  for each row execute function public.set_updated_at();

alter table public.support_requests enable row level security;
revoke all on public.support_requests from anon, authenticated;
-- No anon/authenticated RLS policies intentionally:
-- All submissions pass through rate-limited server route POST /api/support using service-role,
-- and only project administrators review requests via Supabase Dashboard.
