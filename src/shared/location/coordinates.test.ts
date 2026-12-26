import { describe, expect, it } from "vitest"

import { distanceMeters } from "./coordinates"

describe("두 점 사이의 거리를 잰다", () => {
  const cityHall = { longitude: 126.978, latitude: 37.566 }

  it("같은 점이면 0 이다", () => {
    expect(distanceMeters(cityHall, cityHall)).toBe(0)
  })

  it("서울시청에서 강남역까지는 직선으로 8.7km 쯤이다", () => {
    const gangnam = { longitude: 127.0276, latitude: 37.4979 }

    expect(distanceMeters(cityHall, gangnam) / 1000).toBeCloseTo(8.7, 1)
  })

  it("위도 0.001 도는 111m 쯤이다", () => {
    const north = { ...cityHall, latitude: cityHall.latitude + 0.001 }

    expect(distanceMeters(cityHall, north)).toBeCloseTo(111.2, 0)
  })

  it("어느 쪽에서 재도 같다", () => {
    const other = { longitude: 129.0756, latitude: 35.1796 }

    expect(distanceMeters(cityHall, other)).toBe(
      distanceMeters(other, cityHall),
    )
  })
})
