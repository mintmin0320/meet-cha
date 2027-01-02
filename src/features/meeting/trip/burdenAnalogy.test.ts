import { describe, expect, it } from "vitest"

import { fareAnalogy, timeAnalogy } from "./burdenAnalogy"

describe("timeAnalogy", () => {
  it("구간 경계에서 빗대는 말이 바뀐다", () => {
    expect(timeAnalogy(0)).toContain("컵라면")
    expect(timeAnalogy(59)).toBe("간단한 유튜브 동영상을 볼 수 있는")
    expect(timeAnalogy(60)).toContain("축구")
    expect(timeAnalogy(120)).toContain("어벤져스")
    expect(timeAnalogy(300)).toContain("하루 일하는")
    expect(timeAnalogy(600)).toContain("거의 비행기")
  })
})

describe("fareAnalogy", () => {
  it("구간 경계에서 빗대는 말이 바뀐다", () => {
    expect(fareAnalogy(0)).toContain("더치페이")
    expect(fareAnalogy(1000)).toContain("불량식품")
    expect(fareAnalogy(1001)).toContain("간단한 간식")
    expect(fareAnalogy(3001)).toContain("카페 음료")
    expect(fareAnalogy(6001)).toContain("국밥")
    expect(fareAnalogy(10000)).toContain("넷플릭스")
    expect(fareAnalogy(15000)).toContain("영화관")
    expect(fareAnalogy(23000)).toContain("치킨")
    expect(fareAnalogy(30000)).toContain("탕후루")
  })

  it("숫자를 되풀이하지 않는다 — 영수증의 다른 줄에 있다", () => {
    expect(fareAnalogy(12500)).not.toMatch(/12,?500/)
    expect(timeAnalogy(125)).not.toMatch(/125|2시간/)
  })
})
