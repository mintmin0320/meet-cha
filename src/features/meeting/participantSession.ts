import "server-only"

import { cookies } from "next/headers"

import { seatCookieName } from "./seatCookie"

/**
 * 참가 세션 — "이 브라우저는 이 약속의 어느 자리인가".
 *
 * 옛 프로젝트는 신원을 URL 쿼리(`?userId=`)로 넘겨서 링크를 연 사람이 보낸 사람이
 * 돼버렸다. 여기서는 자리를 서버가 배정하고 그 증명만 httpOnly 쿠키에 심는다 —
 * 브라우저 스크립트가 읽지도, 고쳐 열지도 못한다. 쿠키의 모양은 `seatCookie.ts` 에 있다.
 */
export async function readSeatToken(meetingId: string): Promise<string | null> {
  const store = await cookies()
  return store.get(seatCookieName(meetingId))?.value ?? null
}
