import { describe, expect, it } from "vitest"

import {
  applyLocation,
  checkDepart,
  formatDistance,
  liveTripPath,
  liveTripPhase,
  readLocationReport,
  remainingMeters,
  spotLookup,
  staleMinutes,
  type LiveTrip,
  type LocationReport,
} from "./liveTrip"

const onTheWay: LiveTrip = {
  departedAt: "2026-12-27T01:00:00.000Z",
  endedAt: null,
  endReason: null,
  location: null,
  origin: null,
}
const stopped: LiveTrip = {
  ...onTheWay,
  endedAt: "2026-12-27T02:00:00.000Z",
  endReason: "stopped",
}
const arrived: LiveTrip = {
  ...onTheWay,
  endedAt: "2026-12-27T02:00:00.000Z",
  endReason: "arrived",
}
const expired: LiveTrip = {
  ...onTheWay,
  endedAt: "2026-12-27T02:00:00.000Z",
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

const cityHall = { longitude: 126.978, latitude: 37.566 }
const halfway = { longitude: 127.003, latitude: 37.532 }
const gangnam = { longitude: 127.028, latitude: 37.498 }

function report(
  coordinates: typeof cityHall,
  measuredAt: string,
): LocationReport {
  return { coordinates, accuracyMeters: 20, measuredAt }
}

describe("올라온 위치를 받는다", () => {
  const at0 = report(cityHall, "2026-12-27T01:00:10.000Z")
  const at1 = report(halfway, "2026-12-27T01:00:20.000Z")

  it("가는 중에 올라온 위치는 최근 위치가 된다 — 기기가 잰 때와 서버가 받은 때가 같이 남는다", () => {
    const next = applyLocation(onTheWay, at0, "2026-12-27T01:00:11.000Z")

    expect(next.location).toEqual({
      coordinates: cityHall,
      accuracyMeters: 20,
      measuredAt: "2026-12-27T01:00:10.000Z",
      receivedAt: "2026-12-27T01:00:11.000Z",
    })
  })

  it("서버에는 가장 최근 위치 하나만 남는다 — 새 위치가 앞의 것을 덮는다", () => {
    const first = applyLocation(onTheWay, at0, "t1")
    const second = applyLocation(first, at1, "t2")

    expect(second.location?.coordinates).toEqual(halfway)
    expect(second.location?.measuredAt).toBe(at1.measuredAt)
  })

  it("먼저 잰 위치가 나중에 도착해도 되돌아가지 않는다", () => {
    const latest = applyLocation(onTheWay, at1, "t1")

    expect(applyLocation(latest, at0, "t2")).toBe(latest)
  })

  it("같은 위치가 두 번 와도 아무것도 바뀌지 않는다", () => {
    const once = applyLocation(onTheWay, at0, "t1")

    expect(applyLocation(once, at0, "t2")).toBe(once)
  })

  it("가는 중이 아닌 약속에 온 위치는 버린다 — 도착했거나 끝난 뒤에는 남지 않는다", () => {
    for (const over of [stopped, arrived, expired]) {
      expect(applyLocation(over, at0, "t1")).toBe(over)
    }
  })

  it("출발한 자리는 출발을 누른 뒤 처음 올라온 위치다 — 그 뒤에는 바뀌지 않는다", () => {
    const first = applyLocation(onTheWay, at0, "t1")
    const second = applyLocation(first, at1, "t2")

    expect(first.origin).toEqual(cityHall)
    expect(second.origin).toEqual(cityHall)
  })
})

describe("올라온 위치의 모양을 본다", () => {
  const good = {
    coordinates: cityHall,
    accuracyMeters: 20,
    measuredAt: "2026-12-27T01:00:10.000Z",
  }

  it("좌표, 오차, 잰 때가 다 읽히면 받는다", () => {
    expect(readLocationReport(good)).toEqual(good)
  })

  it("잰 때는 한 가지 모양으로 맞춘다 — 순서를 글자로 견줄 수 있게", () => {
    expect(
      readLocationReport({ ...good, measuredAt: "2026-12-27T10:00:10+09:00" })
        ?.measuredAt,
    ).toBe("2026-12-27T01:00:10.000Z")
  })

  it("하나라도 읽히지 않으면 받지 않는다", () => {
    for (const broken of [
      null,
      "여기",
      { ...good, coordinates: { longitude: 999, latitude: 0 } },
      { ...good, accuracyMeters: -1 },
      { ...good, accuracyMeters: "20" },
      { ...good, measuredAt: "언젠가" },
      { ...good, measuredAt: 1766797210000 },
    ]) {
      expect(readLocationReport(broken)).toBeNull()
    }
  })
})

describe("남은 거리", () => {
  const spot = { label: "강남역", coordinates: gangnam }

  it("최근 위치에서 만날 곳까지의 직선 거리다", () => {
    const located = applyLocation(
      onTheWay,
      report(cityHall, "2026-12-27T01:00:10.000Z"),
      "t1",
    )

    const meters = remainingMeters(located, spot)
    expect(meters).toBeGreaterThan(8000)
    expect(meters).toBeLessThan(9500)
  })

  it("가까이 갈수록 준다", () => {
    const far = applyLocation(
      onTheWay,
      report(cityHall, "2026-12-27T01:00:10.000Z"),
      "t1",
    )
    const near = applyLocation(
      far,
      report(halfway, "2026-12-27T01:00:20.000Z"),
      "t2",
    )

    expect(remainingMeters(near, spot)!).toBeLessThan(
      remainingMeters(far, spot)!,
    )
  })

  it("위치가 아직 한 번도 안 왔거나 만날 곳의 좌표가 없으면 모른다", () => {
    const located = applyLocation(
      onTheWay,
      report(cityHall, "2026-12-27T01:00:10.000Z"),
      "t1",
    )

    expect(remainingMeters(onTheWay, spot)).toBeNull()
    expect(remainingMeters(located, { label: "강남역" })).toBeNull()
    expect(remainingMeters(null, spot)).toBeNull()
  })

  it("가는 중이 아니면 남은 거리가 없다", () => {
    expect(remainingMeters(stopped, spot)).toBeNull()
  })

  it("1km 안쪽은 10m 단위로, 그 밖은 0.1km 단위로 적는다", () => {
    expect(formatDistance(347)).toBe("350m")
    expect(formatDistance(4)).toBe("0m")
    expect(formatDistance(996)).toBe("1.0km")
    expect(formatDistance(1234)).toBe("1.2km")
    expect(formatDistance(8712)).toBe("8.7km")
  })
})

describe("위치가 한동안 안 오면", () => {
  const located = applyLocation(
    onTheWay,
    report(cityHall, "2026-12-27T01:00:10.000Z"),
    "2026-12-27T01:00:11.000Z",
  )

  it("받은 지 1분이 안 됐으면 끊긴 게 아니다", () => {
    expect(
      staleMinutes(located, new Date("2026-12-27T01:01:10.000Z")),
    ).toBeNull()
  })

  it("1분 넘게 안 오면 마지막으로 확인된 지 몇 분인지 알린다", () => {
    expect(staleMinutes(located, new Date("2026-12-27T01:01:12.000Z"))).toBe(1)
    expect(staleMinutes(located, new Date("2026-12-27T01:07:50.000Z"))).toBe(7)
  })

  it("끊김은 서버가 받은 때로 잰다 — 기기 시계가 틀려도 흔들리지 않는다", () => {
    const wrongClock = applyLocation(
      onTheWay,
      report(cityHall, "2020-01-01T00:00:00.000Z"),
      "2026-12-27T01:00:11.000Z",
    )

    expect(
      staleMinutes(wrongClock, new Date("2026-12-27T01:00:30.000Z")),
    ).toBeNull()
  })

  it("위치가 한 번도 안 왔거나 가는 중이 아니면 알릴 것이 없다", () => {
    const later = new Date("2026-12-27T05:00:00.000Z")

    expect(staleMinutes(onTheWay, later)).toBeNull()
    expect(staleMinutes(stopped, later)).toBeNull()
    expect(staleMinutes(null, later)).toBeNull()
  })
})
