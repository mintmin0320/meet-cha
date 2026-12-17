import { describe, expect, it } from "vitest"

import type { Gacha } from "../gacha/gacha"
import {
  NOTE_MAX_LENGTH,
  checkNote,
  markBestRoute,
  selectedRoute,
  tripStep,
  tripStepPath,
  type Trip,
} from "./trip"

const routes = markBestRoute([
  {
    id: "a",
    transports: ["subway"],
    durationMinutes: 90,
    fareWon: 3000,
    transferCount: 1,
  },
  {
    id: "b",
    transports: ["train"],
    durationMinutes: 60,
    fareWon: 9000,
    transferCount: 0,
  },
  {
    id: "c",
    transports: ["cityBus"],
    durationMinutes: 60,
    fareWon: 2000,
    transferCount: 2,
  },
])

const trip: Trip = {
  travelerId: "p1",
  proposalId: "pr1",
  routes,
  selectedRouteId: null,
  note: null,
}

const gacha: Gacha = { prizeById: "p1", prize: "밥 사기", draw: null }

describe("markBestRoute", () => {
  it("가장 빠른 경로 하나에만 표시한다. 같은 시간이면 앞선 것", () => {
    expect(routes.map((route) => route.isBest)).toEqual([false, true, false])
  })
})

describe("selectedRoute", () => {
  it("고른 경로를 돌려주고, 안 골랐거나 없는 번호면 null", () => {
    expect(selectedRoute(trip)).toBeNull()
    expect(selectedRoute({ ...trip, selectedRouteId: "c" })?.id).toBe("c")
    expect(selectedRoute({ ...trip, selectedRouteId: "없음" })).toBeNull()
  })
})

describe("tripStep", () => {
  it("경로 → 조건 → 한마디 → 공유 순으로 나아간다", () => {
    const chosen = { ...trip, selectedRouteId: "b" }

    expect(tripStep(trip, null)).toBe("chooseRoute")
    expect(tripStep(trip, gacha)).toBe("chooseRoute")
    expect(tripStep(chosen, null)).toBe("setPrize")
    expect(tripStep(chosen, gacha)).toBe("writeNote")
    expect(tripStep({ ...chosen, note: "곧 봐" }, gacha)).toBe("share")
  })
})

describe("tripStepPath", () => {
  it("걸음마다 약속 번호 아래의 화면 주소가 있다", () => {
    expect(tripStepPath("m1", "chooseRoute")).toBe("/m/m1/route-choice")
    expect(tripStepPath("m1", "setPrize")).toBe("/m/m1/gacha-create")
    expect(tripStepPath("m1", "writeNote")).toBe("/m/m1/message-choice")
    expect(tripStepPath("m1", "share")).toBe("/m/m1/share")
  })
})

describe("checkNote", () => {
  it("공백을 떼고 받고, 비었거나 상한을 넘으면 거른다", () => {
    expect(checkNote(" 곧 봐 ")).toEqual({ ok: true, note: "곧 봐" })
    expect(checkNote("")).toEqual({ ok: false, reason: "empty" })
    expect(checkNote(undefined)).toEqual({ ok: false, reason: "empty" })
    expect(checkNote("가".repeat(NOTE_MAX_LENGTH)).ok).toBe(true)
    expect(checkNote("가".repeat(NOTE_MAX_LENGTH + 1))).toEqual({
      ok: false,
      reason: "tooLong",
    })
  })
})
