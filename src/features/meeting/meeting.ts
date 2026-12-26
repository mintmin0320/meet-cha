import { BASE_URL } from "@/shared/config/env"

import type { Gacha } from "./gacha/gacha"
import type { Trip } from "./trip/trip"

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
   * 이 사람이 어디서 오는지. 이동 부담을 재는 기준점이다.
   * **본인 화면에만 보여 준다** — 집 주소일 수 있어 상대에게는 정했는지 여부만 알린다.
   */
  departure: Place | null
  joinedAt: string
}

export type Meeting = {
  id: string
  participants: Participant[]
  /** 주고받은 제안이 쌓이는 이력. 최신이 뒤로 간다. */
  proposals: Proposal[]
  /**
   * 가는 사람이 처음부터 정해진 약속이면 그 진행이 여기 담긴다.
   * 제안을 주고받아 정하는 약속은 null 이다.
   */
  trip: Trip | null
  createdAt: string
}

/** 빈 자리를 차지하려는 시도의 결과. */
export type SeatClaim =
  /** `token` 은 자리의 주인임을 증명하는 값이다. 여기서 한 번만 나오고, httpOnly 쿠키에만 담는다. */
  | { status: "claimed"; participant: Participant; token: string }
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
 * `label` 은 화면에 보이는 한 줄, `roadAddress` 는 주소 검색으로 고른 주소다.
 * 사람이 손으로만 적은 장소는 주소가 없다 — 그런 장소는 이동 부담을 잴 수 없다.
 * `coordinates` 는 서버가 그 주소로 구한 좌표다. 좌표를 저장하기 전에 만든 약속에는 없다.
 */
export type Place = {
  label: string
  roadAddress?: string
  coordinates?: Coordinates
}

/** 지도 위의 한 점. 경도·위도의 순서를 헷갈리지 않게 이름으로 든다. */
export type Coordinates = {
  longitude: number
  latitude: number
}

/** 좌표로 읽을 수 있는 값인지 본다. 숫자가 아니거나 지구 밖이면 좌표가 아니다. */
export function readCoordinates(value: unknown): Coordinates | null {
  if (typeof value !== "object" || value === null) return null
  if (!("longitude" in value) || !("latitude" in value)) return null

  const { longitude, latitude } = value
  if (typeof longitude !== "number" || typeof latitude !== "number") return null
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null
  if (Math.abs(longitude) > 180 || Math.abs(latitude) > 90) return null

  return { longitude, latitude }
}

/** 한 줄로 읽히는 길이까지만 받는다. 서버가 판정하고, 폼은 같은 값을 힌트로만 쓴다. */
export const PLACE_LABEL_MAX_LENGTH = 30

/** 주소 검색이 돌려주는 값의 상한. 실제 도로명 주소는 이보다 한참 짧다. */
export const PLACE_ADDRESS_MAX_LENGTH = 100

export type Proposal = {
  id: string
  /** 누가 냈나. 자리(participant)를 가리키지 사람을 가리키지 않는다. */
  participantId: string
  kind: ProposalKind
  place: Place
  /** 이 제안에 붙은 뽑기. 조건이 걸리기 전에는 없다. */
  gacha: Gacha | null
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
  { ok: true; label: string } | { ok: false; reason: "empty" | "tooLong" }

export function checkPlaceLabel(value: unknown): PlaceLabelCheck {
  if (typeof value !== "string") return { ok: false, reason: "empty" }

  const label = value.trim()
  if (label.length === 0) return { ok: false, reason: "empty" }
  if (label.length > PLACE_LABEL_MAX_LENGTH)
    return { ok: false, reason: "tooLong" }

  return { ok: true, label }
}

/**
 * 주소 검색으로 고른 주소 검사. 화면의 검색 위젯을 거치지 않고도 값이 올 수 있어
 * 서버가 모양만은 본다. **실재하는 주소인지는 여기서 알 수 없다** — 좌표 변환이 붙으면 거기서 걸러진다.
 */
export function checkPlaceAddress(value: unknown): string | null {
  if (typeof value !== "string") return null

  const address = value.trim()
  if (address.length === 0 || address.length > PLACE_ADDRESS_MAX_LENGTH)
    return null

  return address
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
