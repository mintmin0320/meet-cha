import "server-only"

/**
 * 자리 쿠키의 모양 — "이 브라우저는 이 약속의 어느 자리인가"의 증명을 어떻게 심는가.
 *
 * 쿠키를 읽고 심는 곳이 셋이다(화면, 서버 액션, 요청 앞단). 설정값은 여기 한곳에서만 만든다.
 */

/** 자리는 90일 동안 유효하다. 약속 날짜를 입력받지 않으므로 날짜에 맞출 수 없다. */
const SEAT_MAX_AGE_SECONDS = 60 * 60 * 24 * 90

/** 약속마다 쿠키를 따로 둔다. 한 브라우저가 약속 여럿에 동시에 앉을 수 있어야 한다. */
export function seatCookieName(meetingId: string): string {
  return `meetcha_seat_${meetingId}`
}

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

/**
 * 약속을 열 때 다시 심을 자리 쿠키. 가진 자리를 그때부터 다시 90일로 늘린다.
 *
 * 자리가 없으면 null 이다 — 여는 것만으로 자리를 만들지 않는다. 값이 진짜 자리인지는
 * 여기서 보지 않는다(저장소를 부르지 않는다). 가짜 값은 늘려도 여전히 가짜다.
 */
export function renewedSeatCookie(
  pathname: string,
  sentCookie: (name: string) => string | undefined,
) {
  const [, root, meetingId] = pathname.split("/")
  if (root !== "m" || !meetingId) return null

  const token = sentCookie(seatCookieName(meetingId))
  return token ? seatCookie(meetingId, token) : null
}
