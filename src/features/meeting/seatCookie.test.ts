import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { renewedSeatCookie, seatCookie } from "./seatCookie"

const DAY_SECONDS = 60 * 60 * 24

/** 브라우저가 보낸 쿠키. 이름으로 값을 찾는다. */
function sent(cookies: Record<string, string>) {
  return (name: string) => cookies[name]
}

describe("seatCookie", () => {
  it("자리는 90일 동안 유효하다", () => {
    expect(seatCookie("abc", "토큰").maxAge).toBe(90 * DAY_SECONDS)
  })

  it("8일 전에 받은 자리로 약속에 들어갈 수 있다", () => {
    expect(seatCookie("abc", "토큰").maxAge).toBeGreaterThan(8 * DAY_SECONDS)
  })

  it("자리는 그 약속의 주소에서만 오간다", () => {
    expect(seatCookie("abc", "토큰").path).toBe("/m/abc")
  })
})

describe("renewedSeatCookie", () => {
  const mine = sent({ [seatCookie("abc", "토큰").name]: "토큰" })

  it("약속을 열면 가진 자리가 그때부터 다시 90일이다", () => {
    expect(renewedSeatCookie("/m/abc", mine)).toEqual(seatCookie("abc", "토큰"))
  })

  it("약속 아래의 화면을 열어도 연장된다", () => {
    expect(renewedSeatCookie("/m/abc/share", mine)).toEqual(
      seatCookie("abc", "토큰"),
    )
  })

  it("자리가 없는 브라우저에는 여는 것만으로 자리를 만들어 주지 않는다", () => {
    expect(renewedSeatCookie("/m/abc", sent({}))).toBeNull()
  })

  it("다른 약속을 열 때는 이 약속의 자리를 건드리지 않는다", () => {
    expect(renewedSeatCookie("/m/xyz", mine)).toBeNull()
  })

  it("약속 밖의 주소에서는 아무것도 하지 않는다", () => {
    expect(renewedSeatCookie("/", mine)).toBeNull()
    expect(renewedSeatCookie("/address-search", mine)).toBeNull()
    expect(renewedSeatCookie("/m", mine)).toBeNull()
  })
})
