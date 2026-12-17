import { describe, expect, it } from "vitest"

import {
  PRIZE_MAX_LENGTH,
  checkPrize,
  gachaStage,
  pickCapsule,
  prizeInCapsule,
  type Gacha,
} from "./gacha"

const gacha: Gacha = { prizeById: "p1", prize: "밥 사기", draw: null }

describe("pickCapsule", () => {
  it("0 이상 1 미만의 수를 세 캡슐에 고르게 나눈다", () => {
    expect(pickCapsule(0)).toBe("mint")
    expect(pickCapsule(0.34)).toBe("orange")
    expect(pickCapsule(0.67)).toBe("yellow")
    expect(pickCapsule(0.999)).toBe("yellow")
  })

  it("범위를 벗어난 수가 와도 캡슐 밖으로 나가지 않는다", () => {
    expect(pickCapsule(1)).toBe("yellow")
    expect(pickCapsule(-0.5)).toBe("mint")
  })
})

describe("prizeInCapsule", () => {
  it("민트에는 건 조건이, 나머지에는 기본 내용물이 들어 있다", () => {
    expect(prizeInCapsule(gacha, "mint")).toBe("밥 사기")
    expect(prizeInCapsule(gacha, "orange")).toBe("영화 티켓 반띵")
    expect(prizeInCapsule(gacha, "yellow")).toBe("카페 음료 사주기")
  })
})

describe("checkPrize", () => {
  it("앞뒤 공백을 떼고 받는다", () => {
    expect(checkPrize("  밥 사기 ")).toEqual({ ok: true, prize: "밥 사기" })
  })

  it("비었거나 글자가 아니면 거른다", () => {
    expect(checkPrize("   ")).toEqual({ ok: false, reason: "empty" })
    expect(checkPrize(null)).toEqual({ ok: false, reason: "empty" })
  })

  it("상한까지는 받고 넘으면 거른다", () => {
    expect(checkPrize("가".repeat(PRIZE_MAX_LENGTH)).ok).toBe(true)
    expect(checkPrize("가".repeat(PRIZE_MAX_LENGTH + 1))).toEqual({
      ok: false,
      reason: "tooLong",
    })
  })
})

describe("gachaStage", () => {
  it("조건 → 뽑기 → 결과 순으로 나아간다", () => {
    expect(gachaStage(null)).toBe("needsPrize")
    expect(gachaStage(gacha)).toBe("readyToDraw")
    expect(
      gachaStage({
        ...gacha,
        draw: {
          capsule: "mint",
          prize: "밥 사기",
          drawnById: "p2",
          drawnAt: "2026-12-17T00:00:00.000Z",
        },
      }),
    ).toBe("drawn")
  })
})
