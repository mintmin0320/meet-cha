import { describe, expect, it } from "vitest"

import { shownSubject } from "./mapSubject"

describe("시작 화면의 지도가 보여 주는 것", () => {
  it("보여 달라고 한 쪽을 보여 준다", () => {
    expect(shownSubject("me", true)).toBe("me")
    expect(shownSubject("spot", true)).toBe("spot")
  })

  it("만날 곳을 보여 달라고 했는데 좌표를 모르면 내 위치를 보여 준다", () => {
    expect(shownSubject("spot", false)).toBe("me")
  })

  it("내 위치를 잠깐 놓쳐도 만날 곳으로 넘어가지 않는다", () => {
    expect(shownSubject("me", true)).toBe("me")
  })
})
