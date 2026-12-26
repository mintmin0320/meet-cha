import { describe, expect, it } from "vitest"

import {
  createLocationStore,
  type LocationFix,
  type LocationReading,
  type LocationSource,
} from "./locationStore"

const cityHall: LocationFix = {
  coordinates: { longitude: 126.978, latitude: 37.566 },
  accuracyMeters: 12,
}
const gangnam: LocationFix = {
  coordinates: { longitude: 127.028, latitude: 37.498 },
  accuracyMeters: 30,
}

/** 손으로 위치를 흘려보내는 가짜 출처. 추적이 몇 번 열리고 닫혔는지 센다. */
function fakeSource() {
  const watchers = new Set<(reading: LocationReading) => void>()
  const counts = { opened: 0, closed: 0 }
  const source: LocationSource = {
    watch(onReading) {
      counts.opened += 1
      watchers.add(onReading)
      return () => {
        counts.closed += 1
        watchers.delete(onReading)
      }
    },
  }
  return {
    source,
    counts,
    emit(reading: LocationReading) {
      for (const watcher of [...watchers]) watcher(reading)
    },
    /** 추적을 닫은 뒤에도 출처가 뒤늦게 부르는 경우 */
    lateWatcher: () => [...watchers][0],
  }
}

describe("위치 추적은 하나만 연다", () => {
  it("아무 화면도 위치를 쓰지 않으면 추적을 열지 않는다", () => {
    const { source, counts } = fakeSource()
    createLocationStore(source)

    expect(counts.opened).toBe(0)
  })

  it("위치를 쓰는 화면이 둘이어도 추적은 하나만 열린다", () => {
    const { source, counts } = fakeSource()
    const store = createLocationStore(source)

    store.subscribe(() => {})
    store.subscribe(() => {})

    expect(counts.opened).toBe(1)
  })

  it("화면 하나가 닫혀도 다른 화면이 쓰고 있으면 추적은 열려 있다", () => {
    const { source, counts } = fakeSource()
    const store = createLocationStore(source)

    const closeFirst = store.subscribe(() => {})
    store.subscribe(() => {})
    closeFirst()

    expect(counts.closed).toBe(0)
  })

  it("마지막 화면이 닫히면 추적도 닫힌다", () => {
    const { source, counts } = fakeSource()
    const store = createLocationStore(source)

    const closeFirst = store.subscribe(() => {})
    const closeSecond = store.subscribe(() => {})
    closeFirst()
    closeSecond()

    expect(counts).toEqual({ opened: 1, closed: 1 })
  })

  it("같은 화면이 두 번 닫혀도 다른 화면의 추적은 닫히지 않는다", () => {
    const { source, counts } = fakeSource()
    const store = createLocationStore(source)

    const closeFirst = store.subscribe(() => {})
    store.subscribe(() => {})
    closeFirst()
    closeFirst()

    expect(counts.closed).toBe(0)
  })

  it("다 닫힌 뒤에 화면이 다시 열리면 추적을 새로 연다", () => {
    const { source, counts } = fakeSource()
    const store = createLocationStore(source)

    store.subscribe(() => {})()
    store.subscribe(() => {})

    expect(counts).toEqual({ opened: 2, closed: 1 })
  })
})

describe("권한 상태가 구분되어 전달된다", () => {
  it("아직 답이 없으면 「묻기 전」이다", () => {
    const { source } = fakeSource()
    const store = createLocationStore(source)
    store.subscribe(() => {})

    expect(store.getSnapshot()).toEqual({ permission: "unasked" })
  })

  it("위치가 오면 「허락」이고 그 위치가 모든 화면에 전달된다", () => {
    const { source, emit } = fakeSource()
    const store = createLocationStore(source)
    const told: string[] = []
    store.subscribe(() => told.push("첫 화면"))
    store.subscribe(() => told.push("둘째 화면"))

    emit({ kind: "fix", fix: cityHall })

    expect(store.getSnapshot()).toEqual({
      permission: "granted",
      fix: cityHall,
    })
    expect(told).toEqual(["첫 화면", "둘째 화면"])
  })

  it("거절하면 「거절」이고 위치는 없다", () => {
    const { source, emit } = fakeSource()
    const store = createLocationStore(source)
    store.subscribe(() => {})

    emit({ kind: "denied" })

    expect(store.getSnapshot()).toEqual({ permission: "denied" })
  })

  it("기기가 위치를 주지 못하면 「못 씀」이다", () => {
    const { source, emit } = fakeSource()
    const store = createLocationStore(source)
    store.subscribe(() => {})

    emit({ kind: "unavailable" })

    expect(store.getSnapshot()).toEqual({ permission: "unavailable" })
  })

  it("위치를 받다가 못 받게 되면 낡은 위치를 들고 있지 않는다", () => {
    const { source, emit } = fakeSource()
    const store = createLocationStore(source)
    store.subscribe(() => {})

    emit({ kind: "fix", fix: cityHall })
    emit({ kind: "unavailable" })

    expect(store.getSnapshot()).toEqual({ permission: "unavailable" })
  })

  it("못 받다가 위치가 오면 다시 「허락」이다", () => {
    const { source, emit } = fakeSource()
    const store = createLocationStore(source)
    store.subscribe(() => {})

    emit({ kind: "unavailable" })
    emit({ kind: "fix", fix: gangnam })

    expect(store.getSnapshot()).toEqual({ permission: "granted", fix: gangnam })
  })

  it("추적을 열자마자 출처가 못 쓴다고 답해도 그 상태가 전달된다", () => {
    const store = createLocationStore({
      watch(onReading) {
        onReading({ kind: "unavailable" })
        return () => {}
      },
    })
    store.subscribe(() => {})

    expect(store.getSnapshot()).toEqual({ permission: "unavailable" })
  })

  it("서버에서는 언제나 「묻기 전」이다", () => {
    const { source, emit } = fakeSource()
    const store = createLocationStore(source)
    store.subscribe(() => {})
    emit({ kind: "fix", fix: cityHall })

    expect(store.getServerSnapshot()).toEqual({ permission: "unasked" })
  })
})

describe("화면을 쓸데없이 다시 그리지 않는다", () => {
  it("바뀐 게 없으면 같은 상태를 그대로 돌려준다", () => {
    const { source, emit } = fakeSource()
    const store = createLocationStore(source)
    store.subscribe(() => {})
    emit({ kind: "fix", fix: cityHall })

    expect(store.getSnapshot()).toBe(store.getSnapshot())
  })

  it("같은 위치가 다시 오면 화면에 알리지 않는다", () => {
    const { source, emit } = fakeSource()
    const store = createLocationStore(source)
    let told = 0
    store.subscribe(() => (told += 1))

    emit({ kind: "fix", fix: cityHall })
    const before = store.getSnapshot()
    emit({
      kind: "fix",
      fix: { ...cityHall, coordinates: { ...cityHall.coordinates } },
    })

    expect(told).toBe(1)
    expect(store.getSnapshot()).toBe(before)
  })

  it("위치가 달라지면 알린다", () => {
    const { source, emit } = fakeSource()
    const store = createLocationStore(source)
    let told = 0
    store.subscribe(() => (told += 1))

    emit({ kind: "fix", fix: cityHall })
    emit({ kind: "fix", fix: gangnam })

    expect(told).toBe(2)
  })

  it("거절이 거듭 와도 한 번만 알린다", () => {
    const { source, emit } = fakeSource()
    const store = createLocationStore(source)
    let told = 0
    store.subscribe(() => (told += 1))

    emit({ kind: "denied" })
    emit({ kind: "denied" })

    expect(told).toBe(1)
  })
})

describe("추적이 닫힌 뒤", () => {
  it("마지막 위치를 버린다 — 낡은 위치를 지금 위치처럼 보여 주지 않는다", () => {
    const { source, emit } = fakeSource()
    const store = createLocationStore(source)
    const close = store.subscribe(() => {})
    emit({ kind: "fix", fix: cityHall })

    close()

    expect(store.getSnapshot()).toEqual({ permission: "unasked" })
  })

  it("거절은 기억한다", () => {
    const { source, emit } = fakeSource()
    const store = createLocationStore(source)
    const close = store.subscribe(() => {})
    emit({ kind: "denied" })

    close()

    expect(store.getSnapshot()).toEqual({ permission: "denied" })
  })

  it("뒤늦게 온 위치는 받지 않는다", () => {
    const { source, lateWatcher } = fakeSource()
    const store = createLocationStore(source)
    const close = store.subscribe(() => {})
    const late = lateWatcher()

    close()
    late({ kind: "fix", fix: cityHall })

    expect(store.getSnapshot()).toEqual({ permission: "unasked" })
  })

  it("닫힌 추적이 뒤늦게 보낸 위치는 새로 연 추적에 섞이지 않는다", () => {
    const { source, lateWatcher } = fakeSource()
    const store = createLocationStore(source)
    const close = store.subscribe(() => {})
    const late = lateWatcher()
    close()
    store.subscribe(() => {})

    late({ kind: "fix", fix: cityHall })

    expect(store.getSnapshot()).toEqual({ permission: "unasked" })
  })
})
