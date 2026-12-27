import { describe, expect, it } from "vitest"

import { distanceMeters, type Coordinates } from "./coordinates"
import {
  createSwitchableLocationSource,
  nudge,
  pickLocationSource,
  readFakeLocation,
  writeFakeLocation,
} from "./fakeLocation"
import type { LocationReading, LocationSource } from "./locationStore"

const cityHall: Coordinates = { longitude: 126.978, latitude: 37.566 }
const gangnam: Coordinates = { longitude: 127.028, latitude: 37.498 }

/** 진짜 출처 자리에 끼우는 것. 추적이 몇 번 열리고 닫혔는지 센다. */
function realSource() {
  const counts = { opened: 0, closed: 0 }
  const source: LocationSource = {
    watch() {
      counts.opened += 1
      return () => {
        counts.closed += 1
      }
    },
  }
  return { source, counts }
}

/** 리모컨이 가짜 위치를 두는 자리. 바꾸면 듣는 쪽에 알린다. */
function fakeSpot(initial: Coordinates | null = null) {
  let at = initial
  const listeners = new Set<() => void>()
  return {
    read: () => at,
    onChange(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    move(next: Coordinates | null) {
      at = next
      for (const listener of [...listeners]) listener()
    },
    listening: () => listeners.size,
  }
}

function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
}

describe("위치의 출처를 고른다", () => {
  it("가짜 위치를 쓰게 빌드하지 않았으면 가짜 위치가 끼어들 길이 없다 — 진짜 출처 그대로다", () => {
    const real = realSource()
    const spot = fakeSpot(cityHall)

    const picked = pickLocationSource({
      fakeBuilt: false,
      real: real.source,
      readFake: spot.read,
      onFakeChange: spot.onChange,
    })

    expect(picked).toBe(real.source)
    picked.watch(() => {})
    expect(spot.listening()).toBe(0)
  })

  it("가짜 위치를 쓰게 빌드했어도 정해 둔 가짜 위치가 없으면 진짜 위치를 쓴다", () => {
    const real = realSource()
    const readings: LocationReading[] = []

    pickLocationSource({
      fakeBuilt: true,
      real: real.source,
      readFake: () => null,
      onFakeChange: () => () => {},
    }).watch((reading) => readings.push(reading))

    expect(real.counts.opened).toBe(1)
    expect(readings).toEqual([])
  })
})

describe("가짜 위치로 바꿔 끼울 수 있는 출처", () => {
  function watchWith(spot: ReturnType<typeof fakeSpot>) {
    const real = realSource()
    const readings: LocationReading[] = []
    const stop = createSwitchableLocationSource({
      real: real.source,
      readFake: spot.read,
      onFakeChange: spot.onChange,
    }).watch((reading) => readings.push(reading))
    const places = () =>
      readings.map((reading) =>
        reading.kind === "fix" ? reading.fix.coordinates : reading.kind,
      )
    return { real, places, stop }
  }

  it("가짜 위치가 있으면 진짜 위치를 묻지 않고 그 자리에 있는 것으로 친다", () => {
    const { real, places } = watchWith(fakeSpot(cityHall))

    expect(places()).toEqual([cityHall])
    expect(real.counts.opened).toBe(0)
  })

  it("가짜 위치는 도착으로 칠 만큼 정확한 값으로 온다", () => {
    const readings: LocationReading[] = []
    createSwitchableLocationSource({
      real: realSource().source,
      readFake: () => cityHall,
      onFakeChange: () => () => {},
    }).watch((reading) => readings.push(reading))

    const [first] = readings
    expect(
      first.kind === "fix" && first.fix.accuracyMeters,
    ).toBeLessThanOrEqual(20)
  })

  it("리모컨에서 위치를 옮기면 화면을 다시 열지 않아도 새 위치를 받는다", () => {
    const spot = fakeSpot(cityHall)
    const { places } = watchWith(spot)

    spot.move(gangnam)

    expect(places()).toEqual([cityHall, gangnam])
  })

  it("진짜 위치를 쓰던 중에 가짜 위치를 정하면 진짜 추적을 닫고 가짜로 넘어간다", () => {
    const spot = fakeSpot(null)
    const { real, places } = watchWith(spot)

    spot.move(cityHall)

    expect(real.counts).toEqual({ opened: 1, closed: 1 })
    expect(places()).toEqual([cityHall])
  })

  it("가짜 위치를 끄면 진짜 위치로 돌아간다", () => {
    const spot = fakeSpot(cityHall)
    const { real } = watchWith(spot)

    spot.move(null)

    expect(real.counts).toEqual({ opened: 1, closed: 0 })
  })

  it("추적을 닫으면 그 뒤의 변화는 듣지 않는다", () => {
    const spot = fakeSpot(null)
    const { real, places, stop } = watchWith(spot)

    stop()
    spot.move(cityHall)

    expect(spot.listening()).toBe(0)
    expect(real.counts).toEqual({ opened: 1, closed: 1 })
    expect(places()).toEqual([])
  })
})

describe("가짜 위치를 두는 자리", () => {
  it("적어 둔 위치를 그대로 읽는다", () => {
    const storage = memoryStorage()

    writeFakeLocation(storage, cityHall)

    expect(readFakeLocation(storage)).toEqual(cityHall)
  })

  it("끄면 아무것도 남지 않는다", () => {
    const storage = memoryStorage()
    writeFakeLocation(storage, cityHall)

    writeFakeLocation(storage, null)

    expect(readFakeLocation(storage)).toBeNull()
  })

  it("좌표로 읽히지 않는 값은 없는 것으로 친다", () => {
    for (const broken of ["", "여기", "{}", '{"longitude":999,"latitude":0}']) {
      expect(
        readFakeLocation(memoryStorage({ "meetcha:fake-location": broken })),
      ).toBeNull()
    }
  })

  it("저장소를 못 쓰는 브라우저에서는 없는 것으로 친다", () => {
    expect(readFakeLocation(undefined)).toBeNull()
    expect(
      readFakeLocation({
        getItem() {
          throw new Error("막혔다")
        },
      }),
    ).toBeNull()
  })
})

describe("조금씩 움직이기", () => {
  it("북쪽으로 50m 옮기면 50m 떨어진 곳이고 동서로는 그대로다", () => {
    const moved = nudge(cityHall, "north", 50)

    expect(distanceMeters(cityHall, moved)).toBeCloseTo(50, 0)
    expect(moved.longitude).toBe(cityHall.longitude)
    expect(moved.latitude).toBeGreaterThan(cityHall.latitude)
  })

  it("동쪽으로 200m 옮기면 200m 떨어진 곳이고 남북으로는 그대로다", () => {
    const moved = nudge(cityHall, "east", 200)

    expect(distanceMeters(cityHall, moved)).toBeCloseTo(200, 0)
    expect(moved.latitude).toBe(cityHall.latitude)
    expect(moved.longitude).toBeGreaterThan(cityHall.longitude)
  })

  it("갔다가 반대로 같은 만큼 오면 제자리다", () => {
    const back = nudge(nudge(cityHall, "south", 200), "north", 200)
    const side = nudge(nudge(cityHall, "west", 50), "east", 50)

    expect(distanceMeters(cityHall, back)).toBeLessThan(0.01)
    expect(distanceMeters(cityHall, side)).toBeLessThan(0.01)
  })
})
