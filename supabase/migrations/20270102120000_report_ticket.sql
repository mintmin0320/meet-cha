-- 올리기 표 — 화면이 꺼진 동안 앱이 가는 사람의 위치를 올릴 때 내는 증명.
--
-- 이 파일은 **두 번 실행해도 같은 결과**가 나오게 쓴다(if not exists).
--
-- 표의 원문은 저장하지 않는다. 자리의 증명(participants.token_hash)과 다른 칸이라, 표로 자리에 앉을 수 없다.
-- 한 가는 중에 살아 있는 표는 하나다 — 다시 받으면 덮어쓰고, 옛 표는 그때부터 맞지 않는다.
-- 끝난 뒤에도 지우지 않는다. 늦게 올린 앱에 「끝났다」고 답하려는 것이고, 끝난 약속은 위치를 받지 않는다.

alter table public.live_trips
  add column if not exists report_ticket_hash text;
