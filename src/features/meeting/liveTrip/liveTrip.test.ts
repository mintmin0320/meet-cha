import { describe, expect, it } from "vitest"

import {
  checkDepart,
  liveTripPath,
  liveTripPhase,
  spotLookup,
  type LiveTrip,
} from "./liveTrip"

const onTheWay: LiveTrip = { departedAt: "t1", endedAt: null, endReason: null }
const stopped: LiveTrip = {
  departedAt: "t1",
  endedAt: "t2",
  endReason: "stopped",
}
const arrived: LiveTrip = {
  departedAt: "t1",
  endedAt: "t2",
  endReason: "arrived",
}
const expired: LiveTrip = {
  departedAt: "t1",
  endedAt: "t2",
  endReason: "expired",
}

describe("약속 당일의 상태", () => {
  it("출발을 누르기 전에는 출발 전이다", () => {
    expect(liveTripPhase(null)).toBe("before")
  })

  it("출발했고 아직 안 끝났으면 가는 중이다", () => {
    expect(liveTripPhase(onTheWay)).toBe("onTheWay")
  })

  it("만날 곳에 닿아 끝났으면 도착이다", () => {
    expect(liveTripPhase(arrived)).toBe("arrived")
  })

  it("직접 껐거나 시간이 지나 끝났으면 끝남이다", () => {
    expect(liveTripPhase(stopped)).toBe("ended")
    expect(liveTripPhase(expired)).toBe("ended")
  })
})

describe("출발할 수 있는가", () => {
  const ready = { isTraveler: true, step: "share", liveTrip: null } as const

  it("링크를 보낼 준비를 마친 가는 사람은 출발할 수 있다", () => {
    expect(checkDepart(ready)).toEqual({ ok: true })
  })

  it("출발은 가는 사람만 누를 수 있다", () => {
    expect(checkDepart({ ...ready, isTraveler: false })).toEqual({
      ok: false,
      reason: "notTraveler",
    })
  })

  it("뽑기 전에도 출발할 수 있다 — 출발은 뽑혔는지를 묻지 않는다", () => {
    // 판정에 뽑기 결과가 들어가지 않는다. 걸음이 「공유」에 닿았는지만 본다.
    expect(Object.keys(ready).sort()).toEqual([
      "isTraveler",
      "liveTrip",
      "step",
    ])
    expect(checkDepart(ready).ok).toBe(true)
  })

  it("경로·조건·한마디를 마치기 전에는 출발하지 못한다", () => {
    for (const step of ["chooseRoute", "setPrize", "writeNote"] as const) {
      expect(checkDepart({ ...ready, step })).toEqual({
        ok: false,
        reason: "notReady",
      })
    }
  })

  it("가는 중에 다시 눌러도 출발이 새로 시작되지 않는다", () => {
    expect(checkDepart({ ...ready, liveTrip: onTheWay })).toEqual({
      ok: false,
      reason: "alreadyDeparted",
    })
  })

  it("도착하거나 끝난 뒤에는 같은 약속에서 다시 출발하지 못한다", () => {
    for (const liveTrip of [stopped, arrived, expired]) {
      expect(checkDepart({ ...ready, liveTrip })).toEqual({
        ok: false,
        reason: "over",
      })
    }
  })
})

describe("출발할 때 만날 곳의 좌표", () => {
  it("좌표가 저장된 약속은 그대로 출발한다", () => {
    expect(
      spotLookup({
        label: "강남역",
        roadAddress: "서울 강남구 강남대로 396",
        coordinates: { longitude: 127.0276, latitude: 37.4979 },
      }),
    ).toEqual({ status: "ready" })
  })

  it("좌표가 없는 옛 약속도 출발할 수 있다 — 주소로 좌표를 구해 채운다", () => {
    expect(
      spotLookup({ label: "강남역", roadAddress: "서울 강남구 강남대로 396" }),
    ).toEqual({ status: "lookUp", roadAddress: "서울 강남구 강남대로 396" })
  })

  it("좌표도 주소도 없는 곳으로는 출발하지 못한다", () => {
    expect(spotLookup({ label: "우리 늘 보던 데" })).toEqual({
      status: "unknown",
    })
  })
})

describe("가는 중 화면의 주소", () => {
  it("약속 아래에 있다", () => {
    expect(liveTripPath("abc")).toBe("/m/abc/on-the-way")
  })
})
