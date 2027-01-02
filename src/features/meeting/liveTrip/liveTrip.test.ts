import { describe, expect, it } from "vitest"

import {
  applyLocation,
  capMeasuredAt,
  checkDepart,
  elapsedMinutes,
  expireIfOverdue,
  splitDistance,
  formatElapsed,
  liveTripPath,
  liveTripPhase,
  marksOrigin,
  readLocationReport,
  remainingMeters,
  spotLookup,
  staleMinutes,
  visibleLocation,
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

/** 만날 곳. 아래 시험들의 약속은 모두 여기서 만난다. */
const spot = { label: "강남역", coordinates: gangnam }
/** 만날 곳에서 북쪽으로 60m 쯤 */
const atTheDoor = { longitude: 127.028, latitude: 37.49854 }
/** 만날 곳에서 북쪽으로 170m 쯤 */
const aBlockAway = { longitude: 127.028, latitude: 37.49953 }

function report(
  coordinates: typeof cityHall,
  measuredAt: string,
  accuracyMeters = 20,
): LocationReport {
  return { coordinates, accuracyMeters, measuredAt }
}

function receive(
  liveTrip: LiveTrip,
  located: LocationReport,
  receivedAt: string,
): LiveTrip {
  return applyLocation(liveTrip, located, receivedAt, spot)
}

describe("올라온 위치를 받는다", () => {
  const at0 = report(cityHall, "2026-12-27T01:00:10.000Z")
  const at1 = report(halfway, "2026-12-27T01:00:20.000Z")

  it("가는 중에 올라온 위치는 최근 위치가 된다 — 기기가 잰 때와 서버가 받은 때가 같이 남는다", () => {
    const next = receive(onTheWay, at0, "2026-12-27T01:00:11.000Z")

    expect(next.location).toEqual({
      coordinates: cityHall,
      accuracyMeters: 20,
      measuredAt: "2026-12-27T01:00:10.000Z",
      receivedAt: "2026-12-27T01:00:11.000Z",
    })
  })

  it("서버에는 가장 최근 위치 하나만 남는다 — 새 위치가 앞의 것을 덮는다", () => {
    const first = receive(onTheWay, at0, "t1")
    const second = receive(first, at1, "t2")

    expect(second.location?.coordinates).toEqual(halfway)
    expect(second.location?.measuredAt).toBe(at1.measuredAt)
  })

  it("먼저 잰 위치가 나중에 도착해도 되돌아가지 않는다", () => {
    const latest = receive(onTheWay, at1, "t1")

    expect(receive(latest, at0, "t2")).toBe(latest)
  })

  it("같은 위치가 두 번 와도 아무것도 바뀌지 않는다", () => {
    const once = receive(onTheWay, at0, "t1")

    expect(receive(once, at0, "t2")).toBe(once)
  })

  it("가는 중이 아닌 약속에 온 위치는 버린다 — 도착했거나 끝난 뒤에는 남지 않는다", () => {
    for (const over of [stopped, arrived, expired]) {
      expect(receive(over, at0, "t1")).toBe(over)
    }
  })

  it("흐릿한 위치(오차 200m 초과)로는 출발한 자리를 정하지 않는다 — 처음 올라온 또렷한 위치가 출발한 자리다", () => {
    const rough = receive(
      onTheWay,
      report(halfway, "2026-12-27T01:00:05.000Z", 900),
      "2026-12-27T01:00:06.000Z",
    )
    const sharp = receive(
      rough,
      report(cityHall, "2026-12-27T01:00:20.000Z", 15),
      "2026-12-27T01:00:21.000Z",
    )

    expect(marksOrigin(report(halfway, "2026-12-27T01:00:05.000Z", 900))).toBe(
      false,
    )
    expect(rough.location?.coordinates).toEqual(halfway)
    expect(rough.origin).toBeNull()
    expect(sharp.origin).toEqual(cityHall)
  })

  it("출발한 자리는 출발을 누른 뒤 처음 올라온 위치다 — 그 뒤에는 바뀌지 않는다", () => {
    const first = receive(onTheWay, at0, "t1")
    const second = receive(first, at1, "t2")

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
  it("최근 위치에서 만날 곳까지의 직선 거리다", () => {
    const located = receive(
      onTheWay,
      report(cityHall, "2026-12-27T01:00:10.000Z"),
      "t1",
    )

    const meters = remainingMeters(located, spot)
    expect(meters).toBeGreaterThan(8000)
    expect(meters).toBeLessThan(9500)
  })

  it("가까이 갈수록 준다", () => {
    const far = receive(
      onTheWay,
      report(cityHall, "2026-12-27T01:00:10.000Z"),
      "t1",
    )
    const near = receive(far, report(halfway, "2026-12-27T01:00:20.000Z"), "t2")

    expect(remainingMeters(near, spot)!).toBeLessThan(
      remainingMeters(far, spot)!,
    )
  })

  it("위치가 아직 한 번도 안 왔거나 만날 곳의 좌표가 없으면 모른다", () => {
    const located = receive(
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
    expect(splitDistance(347)).toEqual({ value: "350", unit: "m" })
    expect(splitDistance(4)).toEqual({ value: "0", unit: "m" })
    expect(splitDistance(996)).toEqual({ value: "1.0", unit: "km" })
    expect(splitDistance(1234)).toEqual({ value: "1.2", unit: "km" })
    expect(splitDistance(8712)).toEqual({ value: "8.7", unit: "km" })
  })
})

describe("받는 사람에게 줄 가는 사람의 좌표", () => {
  /** 출발한 자리에서 북쪽으로 이만큼 간 곳 (위도 1도 ≈ 111.2km) */
  const northOf = (meters: number) => ({
    longitude: cityHall.longitude,
    latitude: cityHall.latitude + meters / 111_195,
  })
  /** 시청에서 출발해 첫 위치가 올라온 진행 */
  const departed = receive(
    onTheWay,
    report(cityHall, "2026-12-27T01:00:05.000Z"),
    "2026-12-27T01:00:06.000Z",
  )
  const moveTo = (
    liveTrip: LiveTrip,
    coordinates: typeof cityHall,
    measuredAt: string,
  ) => receive(liveTrip, report(coordinates, measuredAt), measuredAt)

  it("출발한 자리에 선 채로는 좌표를 주지 않는다", () => {
    expect(visibleLocation(departed)).toBeNull()
  })

  it("출발한 자리에서 300m 안에 있는 동안은 좌표를 주지 않는다", () => {
    expect(
      visibleLocation(
        moveTo(departed, northOf(290), "2026-12-27T01:01:00.000Z"),
      ),
    ).toBeNull()
  })

  it("300m 를 벗어나면 지금 위치를 준다", () => {
    expect(
      visibleLocation(
        moveTo(departed, northOf(310), "2026-12-27T01:01:00.000Z"),
      ),
    ).toEqual(northOf(310))
  })

  it("나갔다가 다시 300m 안으로 돌아오면 다시 가린다", () => {
    const out = moveTo(departed, northOf(800), "2026-12-27T01:05:00.000Z")
    const back = moveTo(out, northOf(120), "2026-12-27T01:10:00.000Z")

    expect(visibleLocation(out)).toEqual(northOf(800))
    expect(visibleLocation(back)).toBeNull()
  })

  it("실내에서 빗나간 위치가 먼저 올라왔다가 또렷해져도 출발한 자리가 드러나지 않는다", () => {
    // 처음에는 1km 밖으로 잘못 잡혔다가, 곧 진짜 자리(시청)로 또렷해진다
    const rough = receive(
      onTheWay,
      report(northOf(1000), "2026-12-27T01:00:05.000Z", 900),
      "2026-12-27T01:00:06.000Z",
    )
    const sharp = moveTo(rough, cityHall, "2026-12-27T01:00:20.000Z")

    expect(visibleLocation(rough)).toBeNull()
    expect(visibleLocation(sharp)).toBeNull()
  })

  it("300m 를 벗어났어도 지금 위치가 흐릿하면 주지 않는다", () => {
    const blurry = receive(
      departed,
      report(northOf(800), "2026-12-27T01:05:00.000Z", 500),
      "2026-12-27T01:05:01.000Z",
    )

    expect(visibleLocation(blurry)).toBeNull()
  })

  it("위치가 아직 안 왔거나 출발한 자리를 모르면 주지 않는다", () => {
    const withoutOrigin = {
      ...moveTo(departed, northOf(800), "2026-12-27T01:05:00.000Z"),
      origin: null,
    }

    expect(visibleLocation(onTheWay)).toBeNull()
    expect(visibleLocation(withoutOrigin)).toBeNull()
  })

  it("가는 중이 아니면 주지 않는다", () => {
    expect(visibleLocation(null)).toBeNull()
    expect(visibleLocation(stopped)).toBeNull()
    expect(visibleLocation(arrived)).toBeNull()
  })
})

describe("위치가 한동안 안 오면", () => {
  const located = receive(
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
    const wrongClock = receive(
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

describe("만날 곳에 닿으면 도착이다", () => {
  const onTheRoad = receive(
    onTheWay,
    report(halfway, "2026-12-27T01:20:00.000Z"),
    "2026-12-27T01:20:01.000Z",
  )

  it("만날 곳에서 100m 안에 들어온 위치가 오면 도착으로 끝난다 — 끝난 때는 서버가 받은 때다", () => {
    const next = receive(
      onTheRoad,
      report(atTheDoor, "2026-12-27T01:42:10.000Z"),
      "2026-12-27T01:42:11.000Z",
    )

    expect(liveTripPhase(next)).toBe("arrived")
    expect(next.endedAt).toBe("2026-12-27T01:42:11.000Z")
  })

  it("도착하면 마지막 위치와 출발한 자리를 지운다 — 남는 것은 출발한 때와 끝난 때, 어떻게 끝났는지뿐이다", () => {
    const next = receive(
      onTheRoad,
      report(atTheDoor, "2026-12-27T01:42:10.000Z"),
      "2026-12-27T01:42:11.000Z",
    )

    expect(next).toEqual({
      departedAt: onTheWay.departedAt,
      endedAt: "2026-12-27T01:42:11.000Z",
      endReason: "arrived",
      location: null,
      origin: null,
    })
  })

  it("100m 밖이면 아직 가는 중이다", () => {
    const next = receive(
      onTheRoad,
      report(aBlockAway, "2026-12-27T01:42:10.000Z"),
      "t2",
    )

    expect(liveTripPhase(next)).toBe("onTheWay")
    expect(next.location?.coordinates).toEqual(aBlockAway)
  })

  it("위치 오차가 큰 값(200m 초과)으로는 도착 처리하지 않는다 — 위치로만 받는다", () => {
    const rough = receive(
      onTheRoad,
      report(atTheDoor, "2026-12-27T01:42:10.000Z", 201),
      "t2",
    )
    const fine = receive(
      onTheRoad,
      report(atTheDoor, "2026-12-27T01:42:10.000Z", 200),
      "t2",
    )

    expect(liveTripPhase(rough)).toBe("onTheWay")
    expect(rough.location?.coordinates).toEqual(atTheDoor)
    expect(liveTripPhase(fine)).toBe("arrived")
  })

  it("늦게 도착한 옛 위치로는 도착 처리하지 않는다", () => {
    const stale = report(atTheDoor, "2026-12-27T01:10:00.000Z")

    expect(receive(onTheRoad, stale, "t2")).toBe(onTheRoad)
  })

  it("만날 곳의 좌표를 모르면 도착을 판정하지 못한다", () => {
    const next = applyLocation(
      onTheRoad,
      report(atTheDoor, "2026-12-27T01:42:10.000Z"),
      "t2",
      { label: "강남역" },
    )

    expect(liveTripPhase(next)).toBe("onTheWay")
  })

  it("도착한 뒤에 온 위치는 버린다 — 다시 올라가지 않는다", () => {
    const done = receive(
      onTheRoad,
      report(atTheDoor, "2026-12-27T01:42:10.000Z"),
      "t2",
    )

    expect(
      receive(done, report(halfway, "2026-12-27T01:50:00.000Z"), "t3"),
    ).toBe(done)
  })
})

describe("출발하고 6시간이 지나면", () => {
  const located = receive(
    onTheWay,
    report(halfway, "2026-12-27T01:20:00.000Z"),
    "2026-12-27T01:20:01.000Z",
  )

  it("6시간이 되기 전에는 읽어도 가는 중 그대로다", () => {
    const justBefore = new Date("2026-12-27T06:59:59.000Z")

    expect(expireIfOverdue(located, justBefore)).toBe(located)
  })

  it("시간이 지난 가는 중 약속을 읽으면 끝난 것으로 나오고 위치가 지워진다", () => {
    const read = expireIfOverdue(located, new Date("2026-12-27T09:30:00.000Z"))

    expect(liveTripPhase(read)).toBe("ended")
    expect(read).toEqual({
      departedAt: onTheWay.departedAt,
      endedAt: "2026-12-27T07:00:00.000Z",
      endReason: "expired",
      location: null,
      origin: null,
    })
  })

  it("끝난 때는 읽은 때가 아니라 6시간이 된 때다 — 언제 읽어도 같다", () => {
    const soon = expireIfOverdue(located, new Date("2026-12-27T07:00:00.000Z"))
    const muchLater = expireIfOverdue(
      located,
      new Date("2027-01-03T00:00:00.000Z"),
    )

    expect(soon?.endedAt).toBe("2026-12-27T07:00:00.000Z")
    expect(muchLater).toEqual(soon)
  })

  it("이미 끝난 약속과 출발한 적 없는 약속은 그대로다 — 먼저 끝난 이유가 남는다", () => {
    const later = new Date("2026-12-28T00:00:00.000Z")

    expect(expireIfOverdue(arrived, later)).toBe(arrived)
    expect(expireIfOverdue(stopped, later)).toBe(stopped)
    expect(expireIfOverdue(null, later)).toBeNull()
  })
})

describe("걸린 시간", () => {
  it("도착했으면 출발한 때부터 도착한 때까지다", () => {
    expect(elapsedMinutes(arrived)).toBe(60)
    expect(
      elapsedMinutes({ ...arrived, endedAt: "2026-12-27T01:42:50.000Z" }),
    ).toBe(42)
  })

  it("도착하지 못하고 끝났으면 걸린 시간은 없다", () => {
    expect(elapsedMinutes(stopped)).toBeNull()
    expect(elapsedMinutes(expired)).toBeNull()
    expect(elapsedMinutes(onTheWay)).toBeNull()
    expect(elapsedMinutes(null)).toBeNull()
  })

  it("한 시간 안쪽은 분으로, 그 밖은 시간과 분으로 적는다", () => {
    expect(formatElapsed(0)).toBe("1분 미만")
    expect(formatElapsed(42)).toBe("42분")
    expect(formatElapsed(60)).toBe("1시간")
    expect(formatElapsed(83)).toBe("1시간 23분")
  })
})

describe("기기 시계가 앞선 위치", () => {
  const now = new Date("2027-01-02T01:00:00.000Z")
  const at = (measuredAt: string): LocationReport => ({
    coordinates: { longitude: 127, latitude: 37.5 },
    accuracyMeters: 20,
    measuredAt,
  })

  it("1분까지 앞선 시각은 그대로 받는다", () => {
    const report = at("2027-01-02T01:00:30.000Z")
    expect(capMeasuredAt(report, now)).toEqual(report)
  })

  it("먼 앞날의 시각은 당겨서, 그 뒤의 진짜 위치를 막지 못하게 한다", () => {
    const capped = capMeasuredAt(at("9999-12-31T00:00:00.000Z"), now)
    expect(capped.measuredAt).toBe("2027-01-02T01:01:00.000Z")
  })
})
