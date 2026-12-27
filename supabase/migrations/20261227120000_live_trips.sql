-- 약속 당일의 진행 — 가는 사람이 출발을 누른 뒤부터 끝날 때까지.
--
-- 이 파일은 **두 번 실행해도 같은 결과**가 나오게 쓴다(if not exists).
--
-- 약속 하나에 한 줄이다. 줄이 없으면 아직 출발하지 않은 것이다.
-- 여정(trips)과 따로 둔다 — 가는 중에는 이 줄이 몇 초마다 고쳐지는데, 경로 후보가 든 줄을 같이 고치지 않으려는 것이다.
--
-- 쪼개지면 안 되는 규칙은 제약이 지킨다:
--   · 한 약속에서 출발은 한 번뿐이다      → 기본키가 meeting_id
--   · 끝난 약속을 다시 끝내지 않는다      → 코드가 「아직 안 끝난 행만」 고친다 (ended_at is null)

create table if not exists public.live_trips (
  meeting_id text primary key references public.meetings (id) on delete cascade,
  departed_at timestamptz not null default now(),
  -- 아래 둘은 끝나기 전에는 비어 있고, 끝나는 순간 같이 채워진다.
  ended_at timestamptz,
  -- 어떻게 끝났나: 만날 곳에 닿았다 / 직접 껐다 / 시간이 지났다
  end_reason text check (end_reason in ('arrived', 'stopped', 'expired')),
  check ((ended_at is null) = (end_reason is null))
);

alter table public.live_trips enable row level security;

grant select, insert, update, delete on table public.live_trips to service_role;
