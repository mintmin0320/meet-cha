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
 * 그 주소가 여는 약속의 번호. 약속의 주소가 아니면 null 이다.
 *
 * 내 링크(`/m/<약속>/mine/<증명>`)는 여기서 뺀다 — 그 주소는 자리를 **새로** 심는 곳이라,
 * 요청 앞단이 가지고 있던 옛 자리를 같이 심으면 둘이 부딪친다.
 */
function openedMeeting(pathname: string): string | null {
  const [, root, meetingId, section] = pathname.split("/")
  if (root !== "m" || !meetingId || section === "mine") return null
  return meetingId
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
  const meetingId = openedMeeting(pathname)
  if (!meetingId) return null

  const token = sentCookie(seatCookieName(meetingId))
  return token ? seatCookie(meetingId, token) : null
}

/**
 * 이 브라우저가 앉은 약속의 목록. 자리 쿠키는 그 약속의 주소에서만 오가서, 시작 화면은
 * 내가 어느 약속에 앉아 있는지 모른다 — 앱을 껐다 켜면 하던 약속으로 돌아갈 길이 없었다.
 * 그래서 목록을 모든 주소에서 오가는 쿠키에 따로 적는다. 자리 쿠키와 같이 스크립트가 읽지 못한다.
 */
export const HELD_SEATS_COOKIE = "meetcha_seats"

/** 최근 것부터 이만큼만 기억한다. 시작 화면에 보일 만큼이면 된다. */
const HELD_SEATS_LIMIT = 5

export type HeldSeat = { meetingId: string; token: string }

function isHeldSeat(value: unknown): value is [string, string] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((part) => typeof part === "string" && part.length > 0)
  )
}

/** 쿠키에 적힌 목록을 읽는다. 읽히지 않으면 빈 목록이다 — 값이 진짜 자리인지는 저장소가 본다. */
export function readHeldSeats(value: string | undefined): HeldSeat[] {
  if (!value) return []
  try {
    const parsed: unknown = JSON.parse(value)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(isHeldSeat)
      .slice(0, HELD_SEATS_LIMIT)
      .map(([meetingId, token]) => ({ meetingId, token }))
  } catch {
    return []
  }
}

/** 방금 앉았거나 연 약속을 맨 앞에 둔다. 같은 약속은 한 번만 적고, 넘치면 오래된 것부터 뺀다. */
export function withHeldSeat(seats: HeldSeat[], seat: HeldSeat): HeldSeat[] {
  return [
    seat,
    ...seats.filter((held) => held.meetingId !== seat.meetingId),
  ].slice(0, HELD_SEATS_LIMIT)
}

export function heldSeatsCookie(seats: HeldSeat[]) {
  return {
    name: HELD_SEATS_COOKIE,
    value: JSON.stringify(seats.map((seat) => [seat.meetingId, seat.token])),
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SEAT_MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production",
  } as const
}

/**
 * 약속을 열 때 다시 심을 목록. 자리를 가진 약속을 열면 그 약속이 목록의 맨 앞에 온다 —
 * 목록이 생기기 전에 앉은 자리도 한 번 열면 목록에 들어온다. 자리가 없으면 null 이다.
 */
export function renewedHeldSeats(
  pathname: string,
  sentCookie: (name: string) => string | undefined,
) {
  const meetingId = openedMeeting(pathname)
  if (!meetingId) return null

  const token = sentCookie(seatCookieName(meetingId))
  if (!token) return null

  return heldSeatsCookie(
    withHeldSeat(readHeldSeats(sentCookie(HELD_SEATS_COOKIE)), {
      meetingId,
      token,
    }),
  )
}
