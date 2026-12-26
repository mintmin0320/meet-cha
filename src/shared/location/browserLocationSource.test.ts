import { describe, expect, it } from "vitest"

import { createBrowserLocationSource } from "./browserLocationSource"
import type { LocationReading } from "./locationStore"

/** 브라우저의 위치 기능을 흉내 낸다. 성공·실패를 손으로 부른다. */
function fakeGeolocation() {
  let onSuccess: PositionCallback = () => {}
  let onError: PositionErrorCallback = () => {}
  const cleared: number[] = []
  const geolocation = {
    watchPosition(success: PositionCallback, error: PositionErrorCallback) {
      onSuccess = success
      onError = error
      return 7
    },
    clearWatch(id: number) {
      cleared.push(id)
    },
  } as Geolocation
  return {
    geolocation,
    cleared,
    succeed(longitude: number, latitude: number, accuracy: number) {
      onSuccess({
        coords: { longitude, latitude, accuracy },
      } as GeolocationPosition)
    },
    fail(code: number) {
      onError({ code } as GeolocationPositionError)
    },
  }
}

function watch(geolocation: Geolocation | undefined) {
  const readings: LocationReading[] = []
  const stop = createBrowserLocationSource(geolocation).watch((reading) =>
    readings.push(reading),
  )
  return { readings, stop }
}

describe("브라우저에서 위치를 읽는다", () => {
  it("브라우저가 준 위치를 좌표와 오차로 전한다", () => {
    const browser = fakeGeolocation()
    const { readings } = watch(browser.geolocation)

    browser.succeed(126.978, 37.566, 12.4)

    expect(readings).toEqual([
      {
        kind: "fix",
        fix: {
          coordinates: { longitude: 126.978, latitude: 37.566 },
          accuracyMeters: 12.4,
        },
      },
    ])
  })

  it("권한을 거절하면 「거절」로 전한다", () => {
    const browser = fakeGeolocation()
    const { readings } = watch(browser.geolocation)

    browser.fail(1)

    expect(readings).toEqual([{ kind: "denied" }])
  })

  it("위치를 못 잡거나 너무 오래 걸리면 「못 씀」으로 전한다", () => {
    const browser = fakeGeolocation()
    const { readings } = watch(browser.geolocation)

    browser.fail(2)
    browser.fail(3)

    expect(readings).toEqual([{ kind: "unavailable" }, { kind: "unavailable" }])
  })

  it("좌표로 읽을 수 없는 값이 오면 「못 씀」으로 전한다", () => {
    const browser = fakeGeolocation()
    const { readings } = watch(browser.geolocation)

    browser.succeed(Number.NaN, 37.566, 10)

    expect(readings).toEqual([{ kind: "unavailable" }])
  })

  it("위치 기능이 없는 브라우저에서는 「못 씀」으로 전한다", () => {
    const { readings, stop } = watch(undefined)

    expect(readings).toEqual([{ kind: "unavailable" }])
    expect(stop).not.toThrow()
  })

  it("그만 보면 브라우저의 추적을 닫는다", () => {
    const browser = fakeGeolocation()
    const { stop } = watch(browser.geolocation)

    stop()

    expect(browser.cleared).toEqual([7])
  })
})
