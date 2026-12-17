import { describe, expect, it } from "vitest"

import {
  MEETING_CAPACITY,
  PLACE_ADDRESS_MAX_LENGTH,
  PLACE_LABEL_MAX_LENGTH,
  checkPlaceAddress,
  checkPlaceLabel,
  isMeetingFull,
  isProposalKind,
  isProposalOpen,
  meetingInviteUrl,
  roleForSeat,
  type Meeting,
} from "./meeting"

const meetingOf = (count: number) =>
  ({ participants: Array.from({ length: count }, () => ({})) }) as Meeting

describe("자리", () => {
  it("첫 자리가 만든 사람이고 그 뒤는 초대받은 사람이다", () => {
    expect(roleForSeat(0)).toBe("host")
    expect(roleForSeat(1)).toBe("guest")
  })

  it("정원이 차면 꽉 찬 것이고, 그때부터 제안이 열린다", () => {
    expect(isMeetingFull(meetingOf(MEETING_CAPACITY - 1))).toBe(false)
    expect(isProposalOpen(meetingOf(MEETING_CAPACITY - 1))).toBe(false)
    expect(isMeetingFull(meetingOf(MEETING_CAPACITY))).toBe(true)
    expect(isProposalOpen(meetingOf(MEETING_CAPACITY))).toBe(true)
  })
})

describe("제안 입력 검사", () => {
  it("제안 종류는 reach 와 spot 뿐이다", () => {
    expect(isProposalKind("reach")).toBe(true)
    expect(isProposalKind("spot")).toBe(true)
    expect(isProposalKind("other")).toBe(false)
    expect(isProposalKind(undefined)).toBe(false)
  })

  it("장소 한 줄은 공백을 떼고 받고, 비었거나 상한을 넘으면 거른다", () => {
    expect(checkPlaceLabel(" 강남역 ")).toEqual({ ok: true, label: "강남역" })
    expect(checkPlaceLabel(" ")).toEqual({ ok: false, reason: "empty" })
    expect(checkPlaceLabel(3)).toEqual({ ok: false, reason: "empty" })
    expect(checkPlaceLabel("가".repeat(PLACE_LABEL_MAX_LENGTH)).ok).toBe(true)
    expect(checkPlaceLabel("가".repeat(PLACE_LABEL_MAX_LENGTH + 1))).toEqual({
      ok: false,
      reason: "tooLong",
    })
  })

  it("주소는 모양만 본다 — 비었거나 너무 길면 null", () => {
    expect(checkPlaceAddress(" 테헤란로 1 ")).toBe("테헤란로 1")
    expect(checkPlaceAddress("")).toBeNull()
    expect(checkPlaceAddress(null)).toBeNull()
    expect(
      checkPlaceAddress("가".repeat(PLACE_ADDRESS_MAX_LENGTH + 1)),
    ).toBeNull()
  })
})

describe("meetingInviteUrl", () => {
  it("주소에 담기는 건 약속 번호 하나뿐이다", () => {
    const url = new URL(meetingInviteUrl("abc123"))

    expect(url.pathname).toBe("/m/abc123")
    expect(url.search).toBe("")
  })
})
