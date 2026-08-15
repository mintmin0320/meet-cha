import { BASE_URL } from "@/shared/config/env"

/**
 * 약속(meeting) — 주고받기가 일어나는 단위.
 *
 * 옛 프로젝트에는 이 개념이 없었다. 식별자가 익명 `user` 하나뿐이라
 * "누구와 누구의 약속"을 담을 그릇이 없었고, 링크를 연 사람이 보낸 사람이 돼버렸다.
 * 여기서는 약속을 1급 개념으로 두고, 사람은 그 약속의 **자리(seat)** 에 배정된다.
 */

/** 만든 쪽 / 초대받아 들어온 쪽. 자리 배정 순서와 그대로 대응된다. */
export type ParticipantRole = "host" | "guest"

/** 한 약속에 들어갈 수 있는 사람 수. 자리를 넘겨받는 규칙이 여기 하나에 걸린다. */
export const MEETING_CAPACITY = 2

export type Participant = {
  id: string
  role: ParticipantRole
  /**
   * 이 자리의 주인임을 증명하는 값. httpOnly 쿠키에만 담고 화면으로 내려보내지 않는다.
   * Supabase 를 붙일 때 익명 인증 세션이 이 자리를 대신한다.
   */
  token: string
  joinedAt: string
}

export type Meeting = {
  id: string
  participants: Participant[]
  createdAt: string
}

/** 빈 자리를 차지하려는 시도의 결과. */
export type SeatClaim =
  | { status: "claimed"; participant: Participant }
  | { status: "full" }
  | { status: "notFound" }

/** 자리 배정 순서가 곧 역할이다. 첫 자리가 약속을 만든 사람. */
export function roleForSeat(seatIndex: number): ParticipantRole {
  return seatIndex === 0 ? "host" : "guest"
}

export function isMeetingFull(meeting: Meeting): boolean {
  return meeting.participants.length >= MEETING_CAPACITY
}

/**
 * 초대 링크. 값을 쿼리로 나르지 않는다 — 주소에 담기는 건 약속 ID 하나뿐이고,
 * 나머지는 전부 서버가 쿠키로 신원을 확인한 뒤 조회한다.
 */
export function meetingInviteUrl(meetingId: string): string {
  return new URL(`/m/${meetingId}`, BASE_URL).toString()
}
