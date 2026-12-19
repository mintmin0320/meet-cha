-- 약속 저장 테이블.
--
-- 이 파일은 **두 번 실행해도 같은 결과**가 나오게 쓴다(if not exists / or replace).
-- 대시보드 SQL Editor 에 붙여 실행해도, GitHub 연동이 다시 적용해도 충돌하지 않는다.
--
-- 접근은 서버(secret 키 = service_role)만 한다. RLS 는 켜 두고 허용 규칙은 두지 않는다 —
-- 브라우저용 키로는 아무 것도 읽거나 쓸 수 없다.
--
-- 쪼개지면 안 되는 규칙 셋은 제약이 지킨다:
--   · 정원을 넘겨 자리를 주지 않는다      → participants (meeting_id, seat) 유일 + seat 범위
--   · 건 조건을 덮어쓰지 않는다          → gachas 의 기본키가 proposal_id
--   · 한 번 뽑으면 다시 뽑히지 않는다     → 코드가 「아직 안 뽑힌 행만」 고친다 (drawn_at is null)

create table if not exists public.meetings (
  id text primary key,
  created_at timestamptz not null default now()
);

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  meeting_id text not null references public.meetings (id) on delete cascade,
  -- 자리 번호. 0 이 약속을 만든 쪽, 1 이 초대받아 들어온 쪽이다.
  seat smallint not null check (seat between 0 and 1),
  -- 자리의 주인임을 증명하는 값의 SHA-256. 원문은 그 사람의 쿠키에만 있다.
  token_hash text not null unique,
  -- 출발 지점 { label, roadAddress? }. 집 주소일 수 있다.
  departure jsonb,
  joined_at timestamptz not null default now(),
  unique (meeting_id, seat)
);

create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  -- 한 약속 안에서 제안이 쌓인 순서.
  seq bigint generated always as identity,
  meeting_id text not null references public.meetings (id) on delete cascade,
  participant_id uuid not null references public.participants (id) on delete cascade,
  kind text not null check (kind in ('reach', 'spot')),
  -- 제안이 가리키는 장소 { label, roadAddress? }
  place jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists proposals_meeting_id_idx
  on public.proposals (meeting_id, seq);

create table if not exists public.gachas (
  proposal_id uuid primary key references public.proposals (id) on delete cascade,
  prize_by_id uuid not null references public.participants (id) on delete cascade,
  prize text not null,
  -- 아래 넷은 뽑히기 전에는 비어 있고, 뽑히는 순간 한꺼번에 채워진다.
  drawn_capsule text check (drawn_capsule in ('mint', 'orange', 'yellow')),
  drawn_prize text,
  drawn_by_id uuid references public.participants (id) on delete cascade,
  drawn_at timestamptz,
  check (
    (drawn_at is null and drawn_capsule is null and drawn_prize is null and drawn_by_id is null)
    or
    (drawn_at is not null and drawn_capsule is not null and drawn_prize is not null and drawn_by_id is not null)
  )
);

create table if not exists public.trips (
  meeting_id text primary key references public.meetings (id) on delete cascade,
  traveler_id uuid not null references public.participants (id) on delete cascade,
  proposal_id uuid not null references public.proposals (id) on delete cascade,
  -- 경로 후보 목록. 한 번 정해지면 바뀌지 않는다.
  routes jsonb not null,
  selected_route_id text,
  note text
);

alter table public.meetings enable row level security;
alter table public.participants enable row level security;
alter table public.proposals enable row level security;
alter table public.gachas enable row level security;
alter table public.trips enable row level security;

grant select, insert, update, delete on table
  public.meetings,
  public.participants,
  public.proposals,
  public.gachas,
  public.trips
to service_role;
