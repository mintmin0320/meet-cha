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
  /** 주고받은 제안이 쌓이는 이력. 최신이 뒤로 간다. */
  proposals: Proposal[]
  createdAt: string
}

/** 빈 자리를 차지하려는 시도의 결과. */
export type SeatClaim =
  | { status: "claimed"; participant: Participant }
  | { status: "full" }
  | { status: "notFound" }

/**
 * 제안의 종류. 두 갈래를 각각 다른 개념으로 두지 않고 한 줄기에 쌓는다 —
 * "여기까지 갈게"와 "여기서 만나자"는 서로에게 답이 되는 같은 대화의 수(手)다.
 */
export type ProposalKind = "reach" | "spot"

/**
 * 제안이 가리키는 장소.
 *
 * 지금은 사람이 적은 한 줄뿐이다. 주소 검색(#10)·좌표 변환(#11)이 붙으면
 * `roadAddress`·`coordinates` 가 **이 안으로** 들어온다 — 그때 `place` 라는
 * 필드 이름과 호출부는 그대로 두고 내용만 자란다.
 */
export type Place = {
  label: string
}

/** 한 줄로 읽히는 길이까지만 받는다. 서버가 판정하고, 폼은 같은 값을 힌트로만 쓴다. */
export const PLACE_LABEL_MAX_LENGTH = 30

export type Proposal = {
  id: string
  /** 누가 냈나. 자리(participant)를 가리키지 사람을 가리키지 않는다. */
  participantId: string
  kind: ProposalKind
  place: Place
  createdAt: string
}

/** 제안 폼이 서버에서 돌려받는 것. 성공하면 돌려줄 말이 없다. */
export type ProposalResult = {
  error: string | null
}

/**
 * 제안은 **두 사람이 다 모인 뒤부터** 열린다.
 * 주고받는 제품이라 받을 사람이 없는 동안의 제안은 성립하지 않는다.
 */
export function isProposalOpen(meeting: Meeting): boolean {
  return meeting.participants.length >= MEETING_CAPACITY
}

export function isProposalKind(value: unknown): value is ProposalKind {
  return value === "reach" || value === "spot"
}

/** 장소 한 줄 검사 결과. 판정을 화면 문구와 분리해 두면 문구가 바뀌어도 규칙은 그대로다. */
export type PlaceLabelCheck =
  | { ok: true; label: string }
  | { ok: false; reason: "empty" | "tooLong" }

export function checkPlaceLabel(value: unknown): PlaceLabelCheck {
  if (typeof value !== "string") return { ok: false, reason: "empty" }

  const label = value.trim()
  if (label.length === 0) return { ok: false, reason: "empty" }
  if (label.length > PLACE_LABEL_MAX_LENGTH) return { ok: false, reason: "tooLong" }

  return { ok: true, label }
}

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
