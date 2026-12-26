import { describe, expect, it } from "vitest"

import type { Coordinates } from "@/shared/location/coordinates"
import {
  createLocationStore,
  type LocationReading,
} from "@/shared/location/locationStore"

import {
  createCurrentPlaceStore,
  type CurrentPlace,
  type PlaceName,
} from "./currentPlace"

const cityHall = { longitude: 126.978, latitude: 37.566 }
/** 시청에서 북쪽으로 22m 쯤 */
const nearCityHall = { longitude: 126.978, latitude: 37.5662 }
const gangnam = { longitude: 127.0276, latitude: 37.4979 }

const cityHallName: PlaceName = {
  label: "서울 중구 세종대로 110 (서울시청)",
  roadAddress: "서울 중구 세종대로 110",
}
const gangnamName: PlaceName = {
  label: "서울 강남구 강남대로 396",
  roadAddress: "서울 강남구 강남대로 396",
}

/** 조회가 끝나기를 기다린다. */
const settle = () => new Promise((resolve) => setTimeout(resolve))

/** 위치를 손으로 흘려보내고, 주소 조회의 답을 손으로 돌려주는 시험대. */
function setup() {
  let emit: (reading: LocationReading) => void = () => {}
  const location = createLocationStore({
    watch(onReading) {
      emit = onReading
      return () => {}
    },
  })
  const lookups: {
    coordinates: Coordinates
    answer: (name: PlaceName | null) => void
    fail: () => void
  }[] = []
  const store = createCurrentPlaceStore(
    location,
    (coordinates) =>
      new Promise((resolve, reject) => {
        lookups.push({
          coordinates,
          answer: resolve,
          fail: () => reject(new Error("조회 실패")),
        })
      }),
  )
  const seen: CurrentPlace["status"][] = []
  const close = store.subscribe(() => seen.push(store.getSnapshot().status))

  return {
    store,
    lookups,
    seen,
    close,
    at(coordinates: Coordinates, accuracyMeters = 10) {
      emit({ kind: "fix", fix: { coordinates, accuracyMeters } })
    },
    emit: (reading: LocationReading) => emit(reading),
  }
}

describe("지금 있는 곳을 출발 지점으로 내놓는다", () => {
  it("위치를 받기 전에는 내놓을 곳이 없다", () => {
    const { store, lookups } = setup()

    expect(store.getSnapshot()).toEqual({ status: "none" })
    expect(lookups).toHaveLength(0)
  })

  it("위치를 받으면 그 자리의 주소를 찾아 좌표와 함께 내놓는다", async () => {
    const { store, lookups, at, seen } = setup()

    at(cityHall)
    expect(store.getSnapshot()).toEqual({ status: "looking" })
    lookups[0].answer(cityHallName)
    await settle()

    expect(store.getSnapshot()).toEqual({
      status: "found",
      place: { ...cityHallName, coordinates: cityHall },
      rough: false,
    })
    expect(seen).toEqual(["looking", "found"])
  })

  it("그 자리에 주소가 없으면 내놓지 않는다 — 주소 검색만 남는다", async () => {
    const { store, lookups, at } = setup()

    at(cityHall)
    lookups[0].answer(null)
    await settle()

    expect(store.getSnapshot()).toEqual({ status: "none" })
  })

  it("주소 조회가 실패해도 화면은 멈추지 않는다 — 내놓지 않을 뿐이다", async () => {
    const { store, lookups, at } = setup()

    at(cityHall)
    lookups[0].fail()
    await settle()

    expect(store.getSnapshot()).toEqual({ status: "none" })
  })

  it("권한을 거절했거나 기기가 위치를 못 주면 내놓지 않는다", async () => {
    for (const kind of ["denied", "unavailable"] as const) {
      const { store, lookups, at, emit } = setup()
      at(cityHall)
      lookups[0].answer(cityHallName)
      await settle()

      emit({ kind })

      expect(store.getSnapshot()).toEqual({ status: "none" })
    }
  })
})

describe("위치가 정확하지 않을 때", () => {
  it("오차가 200m 까지는 그대로 내놓는다", async () => {
    const { store, lookups, at } = setup()

    at(cityHall, 200)
    lookups[0].answer(cityHallName)
    await settle()

    expect(store.getSnapshot()).toMatchObject({ status: "found", rough: false })
  })

  it("오차가 200m 를 넘으면 정확하지 않을 수 있다고 알린다", async () => {
    const { store, lookups, at } = setup()

    at(cityHall, 201)
    lookups[0].answer(cityHallName)
    await settle()

    expect(store.getSnapshot()).toMatchObject({ status: "found", rough: true })
  })

  it("오차가 1km 를 넘으면 내놓지 않고 주소도 조회하지 않는다", () => {
    const { store, lookups, at } = setup()

    at(cityHall, 1001)

    expect(store.getSnapshot()).toEqual({ status: "none" })
    expect(lookups).toHaveLength(0)
  })

  it("제자리에서 위치가 정확해지면 안내를 거둔다 — 주소는 다시 조회하지 않는다", async () => {
    const { store, lookups, at } = setup()
    at(cityHall, 500)
    lookups[0].answer(cityHallName)
    await settle()

    at(nearCityHall, 15)

    expect(store.getSnapshot()).toMatchObject({ status: "found", rough: false })
    expect(lookups).toHaveLength(1)
  })
})

describe("주소 조회를 아낀다", () => {
  it("제자리에서 위치가 조금씩 흔들려도 다시 조회하지 않고, 화면에도 알리지 않는다", async () => {
    const { lookups, at, seen } = setup()
    at(cityHall)
    lookups[0].answer(cityHallName)
    await settle()

    at(nearCityHall)
    at(cityHall, 12)

    expect(lookups).toHaveLength(1)
    expect(seen).toEqual(["looking", "found"])
  })

  it("50m 넘게 움직이면 그 자리의 주소를 다시 찾는다", async () => {
    const { store, lookups, at } = setup()
    at(cityHall)
    lookups[0].answer(cityHallName)
    await settle()

    at(gangnam)
    lookups[1].answer(gangnamName)
    await settle()

    expect(store.getSnapshot()).toMatchObject({
      status: "found",
      place: { ...gangnamName, coordinates: gangnam },
    })
  })

  it("움직인 뒤에 늦게 온 옛 자리의 주소는 버린다", async () => {
    const { store, lookups, at } = setup()
    at(cityHall)
    at(gangnam)

    lookups[1].answer(gangnamName)
    await settle()
    lookups[0].answer(cityHallName)
    await settle()

    expect(store.getSnapshot()).toMatchObject({
      status: "found",
      place: gangnamName,
    })
  })

  it("화면이 닫힌 뒤에 온 주소는 받지 않고, 다시 열면 처음부터 찾는다", async () => {
    const { store, lookups, at, close } = setup()
    at(cityHall)

    close()
    lookups[0].answer(cityHallName)
    await settle()

    expect(store.getSnapshot()).toEqual({ status: "none" })
  })

  it("서버에서는 언제나 내놓을 곳이 없다", () => {
    const { store, at } = setup()
    at(cityHall)

    expect(store.getServerSnapshot()).toEqual({ status: "none" })
  })
})

describe("위치 추적은 하나다", () => {
  it("지도와 「지금 계신 곳」이 같이 떠 있어도 위치 추적은 하나만 열려 있다", () => {
    let opened = 0
    let closed = 0
    const location = createLocationStore({
      watch() {
        opened += 1
        return () => {
          closed += 1
        }
      },
    })
    const currentPlace = createCurrentPlaceStore(location, async () => null)

    const leaveOffer = currentPlace.subscribe(() => {})
    const leaveMap = location.subscribe(() => {})
    expect(opened).toBe(1)

    leaveMap()
    expect(closed).toBe(0)
    leaveOffer()
    expect(closed).toBe(1)
  })
})
