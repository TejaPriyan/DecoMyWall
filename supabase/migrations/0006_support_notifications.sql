-- 0006_support_notifications.sql
-- Adds resolution note, resolution timestamp, and in-app dismissal tracking
-- so users who submit a support or wall-recovery request receive in-app status updates.
-- Keeps RLS strict (server-only via service_role; zero direct anon/authenticated policies).

alter table public.support_requests
  add column if not exists resolution_note text
    check (resolution_note is null or char_length(resolution_note) <= 600),
  add column if not exists resolved_at timestamptz,
  add column if not exists user_dismissed_at timestamptz;

create index if not exists idx_support_requests_requester_user_id
  on public.support_requests (requester_user_id, updated_at desc)
  where requester_user_id is not null;

create index if not exists idx_support_requests_contact_email_lower
  on public.support_requests (lower(contact_email), updated_at desc);

create or replace function public.sync_support_request_resolved_at()
returns trigger
language plpgsql
as $$
begin
  if new.status in ('resolved', 'closed') and old.status not in ('resolved', 'closed') then
    new.resolved_at := coalesce(new.resolved_at, now());
    -- Re-surface the in-app notification if an older ticket gets newly resolved
    new.user_dismissed_at := null;
  elsif new.status in ('open', 'in_progress') and old.status in ('resolved', 'closed') then
    new.resolved_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_support_requests_resolved_at on public.support_requests;
create trigger trg_support_requests_resolved_at
  before update on public.support_requests
  for each row execute function public.sync_support_request_resolved_at();
