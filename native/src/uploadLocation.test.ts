import { describe, expect, it } from "vitest"

import { readAnswer } from "./uploadLocation"

describe("위치를 올린 답", () => {
  it("가는 중이면 계속 올리고, 도착했거나 끝났으면 끝난 것이다", () => {
    expect(readAnswer(200, { phase: "onTheWay" })).toBe("onTheWay")
    expect(readAnswer(200, { phase: "arrived" })).toBe("over")
    expect(readAnswer(200, { phase: "ended" })).toBe("over")
  })

  it("401 은 막힌 표, 400 은 못 쓰는 위치다", () => {
    expect(readAnswer(401, { error: "badTicket" })).toBe("badTicket")
    expect(readAnswer(400, { error: "badLocation" })).toBe("badLocation")
  })

  it("서버 고장이나 모르는 답은 표를 버릴 까닭이 아니다 — 다시 올린다", () => {
    expect(() => readAnswer(500, null)).toThrow()
    expect(() => readAnswer(429, null)).toThrow()
    expect(() => readAnswer(200, null)).toThrow()
    expect(() => readAnswer(200, { phase: "?" })).toThrow()
  })
})
