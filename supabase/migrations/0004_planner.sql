-- 필사 (Pilsa) — 플래너
--
-- 노션을 대신하는 작업 공간. 한 행이 데이터베이스(kind='db') 하나 또는 페이지
-- (kind='page') 하나다. 구조(속성·보기·블록·값)는 모두 `data` jsonb 안에 있고
-- 클라이언트 모델(planner-core.js)과 같은 꼴이다. entries 와 같은 방식으로
-- 행 단위로 동기화한다 — 일기 수백 장을 app_state 한 덩어리로 밀지 않으려고.

create table if not exists public.planner_items (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('db', 'page')),
  parent_id   uuid,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists planner_items_user_kind_idx
  on public.planner_items (user_id, kind, parent_id);

drop trigger if exists planner_items_touch on public.planner_items;
create trigger planner_items_touch before update on public.planner_items
  for each row execute function public.touch_updated_at();

alter table public.planner_items enable row level security;

drop policy if exists "planner_items: own rows" on public.planner_items;
create policy "planner_items: own rows" on public.planner_items
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
