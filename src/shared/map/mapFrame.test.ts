import { describe, expect, it } from "vitest"

import { frameOf, shouldReframe, type MapMark } from "./mapFrame"

const cityHall = { longitude: 126.978, latitude: 37.5665 }
const park = { longitude: 126.9345, latitude: 37.5285 }
const parkEast = { longitude: 126.9385, latitude: 37.5285 }
const gangnam = { longitude: 127.0276, latitude: 37.4979 }
const busan = { longitude: 129.0403, latitude: 35.1151 }

const me = (coordinates = park): MapMark => ({
  id: "me",
  coordinates,
  look: "dot",
})
const spot = (coordinates = gangnam): MapMark => ({
  id: "spot",
  coordinates,
  look: "pin",
})

describe("지도가 비추는 곳", () => {
  it("표시가 없으면 처음 정해 둔 곳을 비춘다", () => {
    expect(frameOf(cityHall, [])).toEqual({ kind: "around", at: cityHall })
  })

  it("표시가 하나면 그곳을 가운데에 두고 비춘다", () => {
    expect(frameOf(cityHall, [me()])).toEqual({ kind: "around", at: park })
  })

  it("표시가 둘이면 둘 다 한 화면에 들어오게 비춘다", () => {
    expect(frameOf(cityHall, [me(), spot()])).toEqual({
      kind: "span",
      points: [park, gangnam],
    })
  })

  it("두 표시가 같은 자리면 그곳 하나를 비춘다", () => {
    expect(frameOf(cityHall, [me(park), spot(park)])).toEqual({
      kind: "around",
      at: park,
    })
  })
})

describe("지도를 다시 맞추는 때", () => {
  it("처음에는 맞춘다", () => {
    expect(shouldReframe(null, [], false)).toBe(true)
  })

  it("표시가 그대로면 맞추지 않는다", () => {
    expect(shouldReframe([me()], [me()], false)).toBe(false)
  })

  it("내 위치가 움직이면 지도가 따라간다", () => {
    expect(shouldReframe([me(park)], [me(parkEast)], false)).toBe(true)
  })

  it("지도를 손으로 옮긴 뒤에는 내 위치가 움직여도 따라가지 않는다", () => {
    expect(shouldReframe([me(park)], [me(parkEast)], true)).toBe(false)
  })

  it("지도를 손으로 옮긴 뒤에도 만날 곳을 정하면 그곳이 보이게 맞춘다", () => {
    expect(shouldReframe([me()], [me(), spot()], true)).toBe(true)
  })

  it("지도를 손으로 옮긴 뒤에도 만날 곳을 바꾸면 다시 맞춘다", () => {
    expect(
      shouldReframe([me(), spot(gangnam)], [me(), spot(busan)], true),
    ).toBe(true)
  })

  it("위치를 처음 알게 되면 지도가 그곳으로 간다", () => {
    expect(shouldReframe([], [me()], false)).toBe(true)
  })

  it("위치를 놓쳐 표시가 다 사라져도 지도는 보던 곳에 그대로 있다", () => {
    expect(shouldReframe([me()], [], false)).toBe(false)
  })

  it("지도를 손으로 옮긴 뒤에는 위치를 잠깐 놓쳤다 다시 잡아도 따라가지 않는다", () => {
    expect(shouldReframe([me(park)], [], true)).toBe(false)
    expect(shouldReframe([], [me(parkEast)], true)).toBe(false)
  })

  it("만날 곳이 그대로면 손으로 옮긴 지도는 내 위치가 움직여도 그대로다", () => {
    expect(
      shouldReframe([me(park), spot()], [me(parkEast), spot()], true),
    ).toBe(false)
  })
})
