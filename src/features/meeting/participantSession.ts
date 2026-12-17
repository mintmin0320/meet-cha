import "server-only"

import { cookies } from "next/headers"

/**
 * 참가 세션 — "이 브라우저는 이 약속의 어느 자리인가".
 *
 * 옛 프로젝트는 신원을 URL 쿼리(`?userId=`)로 넘겨서 링크를 연 사람이 보낸 사람이
 * 돼버렸다. 여기서는 자리를 서버가 배정하고 그 증명만 httpOnly 쿠키에 심는다 —
 * 브라우저 스크립트가 읽지도, 고쳐 열지도 못한다.
 */

const SEAT_MAX_AGE_SECONDS = 60 * 60 * 24 * 7

/** 약속마다 쿠키를 따로 둔다. 한 브라우저가 약속 여럿에 동시에 앉을 수 있어야 한다. */
function seatCookieName(meetingId: string): string {
  return `meetcha_seat_${meetingId}`
}

/**
 * 쿠키를 심을 때 쓸 값. 서버 액션은 `cookies()` 에, 라우트 핸들러는 응답 객체에
 * 각각 심어야 해서 **설정값만** 한곳에서 만들어 준다.
 */
export function seatCookie(meetingId: string, token: string) {
  return {
    name: seatCookieName(meetingId),
    value: token,
    httpOnly: true,
    sameSite: "lax",
    // 해당 약속 경로에서만 오간다. 다른 약속 페이지에 남의 자리 쿠키가 따라붙지 않는다.
    path: `/m/${meetingId}`,
    maxAge: SEAT_MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production",
  } as const
}

export async function readSeatToken(meetingId: string): Promise<string | null> {
  const store = await cookies()
  return store.get(seatCookieName(meetingId))?.value ?? null
}
