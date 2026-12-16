-- Separate from legacy entries and app_state. No existing data is altered.
create table if not exists public.duet_state (
 user_id uuid primary key references auth.users(id) on delete cascade,
 data jsonb not null default '{}'::jsonb,
 revision bigint not null default 1 check (revision > 0),
 updated_at timestamptz not null default now()
);
alter table public.duet_state enable row level security;
revoke all on public.duet_state from anon;
grant select, insert, update on public.duet_state to authenticated;
drop policy if exists duet_read_own on public.duet_state;
create policy duet_read_own on public.duet_state for select to authenticated using (user_id = auth.uid());
drop policy if exists duet_insert_own on public.duet_state;
create policy duet_insert_own on public.duet_state for insert to authenticated with check (user_id = auth.uid());
drop policy if exists duet_update_own on public.duet_state;
create policy duet_update_own on public.duet_state for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
drop trigger if exists duet_touch on public.duet_state;
create trigger duet_touch before update on public.duet_state for each row execute function public.touch_updated_at();
