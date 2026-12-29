import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import {
  HELD_SEATS_COOKIE,
  heldSeatsCookie,
  readHeldSeats,
  renewedHeldSeats,
  renewedSeatCookie,
  seatCookie,
  withHeldSeat,
} from "./seatCookie"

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

describe("앉은 약속의 목록", () => {
  const first = { meetingId: "abc", token: "토큰1" }
  const second = { meetingId: "def", token: "토큰2" }

  it("모든 주소에서 오가고, 자리와 같이 90일 동안 유효하다", () => {
    const cookie = heldSeatsCookie([first])

    expect(cookie.path).toBe("/")
    expect(cookie.maxAge).toBe(90 * DAY_SECONDS)
    expect(cookie.httpOnly).toBe(true)
  })

  it("적은 목록은 그대로 다시 읽힌다", () => {
    expect(readHeldSeats(heldSeatsCookie([first, second]).value)).toEqual([
      first,
      second,
    ])
  })

  it("방금 앉은 약속이 맨 앞에 온다", () => {
    expect(withHeldSeat([first], second)).toEqual([second, first])
  })

  it("같은 약속은 한 번만 적힌다 — 다시 열면 맨 앞으로 올 뿐이다", () => {
    expect(withHeldSeat([second, first], first)).toEqual([first, second])
  })

  it("다섯 개까지만 기억한다 — 넘치면 오래된 것부터 빠진다", () => {
    const many = ["a", "b", "c", "d", "e"].map((meetingId) => ({
      meetingId,
      token: "t",
    }))

    const next = withHeldSeat(many, { meetingId: "new", token: "t" })

    expect(next.map((seat) => seat.meetingId)).toEqual([
      "new",
      "a",
      "b",
      "c",
      "d",
    ])
  })

  it("읽히지 않는 값은 빈 목록이다", () => {
    for (const value of [undefined, "", "{", "null", '"abc"', '{"a":1}']) {
      expect(readHeldSeats(value)).toEqual([])
    }
  })

  it("모양이 틀린 항목은 버리고 나머지만 읽는다", () => {
    const value = JSON.stringify([["abc", "토큰1"], ["def"], [1, 2], "x"])

    expect(readHeldSeats(value)).toEqual([first])
  })

  it("자리를 가진 약속을 열면 그 약속이 목록의 맨 앞에 온다 — 목록이 생기기 전에 앉은 자리도 들어온다", () => {
    const cookies = sent({
      [seatCookie("abc", "토큰1").name]: "토큰1",
      [HELD_SEATS_COOKIE]: heldSeatsCookie([second]).value,
    })

    const renewed = renewedHeldSeats("/m/abc/share", cookies)

    expect(readHeldSeats(renewed?.value)).toEqual([first, second])
  })

  it("자리가 없는 약속을 열어도 목록은 바뀌지 않는다", () => {
    const cookies = sent({
      [HELD_SEATS_COOKIE]: heldSeatsCookie([second]).value,
    })

    expect(renewedHeldSeats("/m/abc", cookies)).toBeNull()
  })

  it("약속이 아닌 주소에서는 목록을 건드리지 않는다", () => {
    const cookies = sent({ [seatCookie("abc", "토큰1").name]: "토큰1" })

    expect(renewedHeldSeats("/address-search", cookies)).toBeNull()
  })
})

describe("내 링크의 주소", () => {
  const cookies = sent({
    [seatCookie("abc", "옛토큰").name]: "옛토큰",
    [HELD_SEATS_COOKIE]: heldSeatsCookie([]).value,
  })

  it("내 링크를 열 때는 요청 앞단이 옛 자리를 다시 심지 않는다 — 그 주소가 새 자리를 심는다", () => {
    expect(renewedSeatCookie("/m/abc/mine/새토큰", cookies)).toBeNull()
    expect(renewedHeldSeats("/m/abc/mine/새토큰", cookies)).toBeNull()
  })
})
