-- 가는 중인 사람의 위치 — 가장 최근 것 하나만 둔다. 지나온 길은 남기지 않는다.
--
-- 이 파일은 **두 번 실행해도 같은 결과**가 나오게 쓴다(if not exists).
--
-- 쪼개지면 안 되는 규칙은 코드가 한 번의 쓰기로 지킨다:
--   · 지금 가진 것보다 나중에 잰 위치만 받는다   → 「located_at 이 비었거나 더 이른 행만」 고친다
--   · 끝난 약속에는 위치를 남기지 않는다         → 「아직 안 끝난 행만」 고친다 (ended_at is null)
--   · 출발한 자리는 한 번만 정해진다             → 「origin 이 빈 행만」 고친다

alter table public.live_trips
  -- 가장 최근 위치 { longitude, latitude, accuracyMeters }
  add column if not exists location jsonb,
  -- 기기가 그 위치를 잰 때. 늦게 도착한 옛 위치를 가려낸다.
  add column if not exists located_at timestamptz,
  -- 서버가 그 위치를 받은 때. 한동안 안 왔는지는 이걸로 잰다.
  add column if not exists location_received_at timestamptz,
  -- 출발한 자리 { longitude, latitude } — 출발을 누른 뒤 처음 올라온 위치. 집일 수 있다. 받는 사람에게 나가지 않는다.
  add column if not exists origin jsonb;
