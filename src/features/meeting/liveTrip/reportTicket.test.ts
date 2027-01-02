import { describe, expect, it, vi } from "vitest"

import { createSecretToken, hashToken } from "../secretToken"

import { matchesReportTicket, readReportTicket } from "./reportTicket"

vi.mock("server-only", () => ({}))

describe("올리기 표", () => {
  const ticket = createSecretToken()
  const savedHash = hashToken(ticket)

  it("그 약속의 표면 받는다", () => {
    expect(matchesReportTicket(ticket, savedHash)).toBe(true)
  })

  it("다른 약속의 표로는 위치를 올리지 못한다", () => {
    expect(matchesReportTicket(createSecretToken(), savedHash)).toBe(false)
  })

  it("고쳐 쓴 표는 받지 않는다", () => {
    expect(matchesReportTicket(`${ticket}x`, savedHash)).toBe(false)
    expect(matchesReportTicket(ticket.slice(1), savedHash)).toBe(false)
  })

  it("저장된 해시를 표로 내도 받지 않는다 — 저장소가 새도 올릴 수 없다", () => {
    expect(matchesReportTicket(savedHash, savedHash)).toBe(false)
  })

  it("표가 없거나 그 약속에 표를 준 적이 없으면 받지 않는다", () => {
    expect(matchesReportTicket(null, savedHash)).toBe(false)
    expect(matchesReportTicket("", savedHash)).toBe(false)
    expect(matchesReportTicket(ticket, null)).toBe(false)
    expect(matchesReportTicket(null, null)).toBe(false)
  })

  it("표는 요청 머리말의 Bearer 로만 읽는다", () => {
    expect(readReportTicket(`Bearer ${ticket}`)).toBe(ticket)
    expect(readReportTicket(ticket)).toBeNull()
    expect(readReportTicket("Bearer ")).toBeNull()
    expect(readReportTicket(`Basic ${ticket}`)).toBeNull()
    expect(readReportTicket(null)).toBeNull()
  })
})
