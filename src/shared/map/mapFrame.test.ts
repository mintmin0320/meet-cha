import { describe, expect, it } from "vitest"

import {
  focusPoint,
  shouldReframe,
  type MapMark,
  type MapScene,
} from "./mapFrame"

const park = { longitude: 126.9345, latitude: 37.5285 }
const parkEast = { longitude: 126.9385, latitude: 37.5285 }
const gangnam = { longitude: 127.0276, latitude: 37.4979 }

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
const scene = (marks: MapMark[], id: string | null, round = 0): MapScene => ({
  marks,
  focus: id === null ? null : { id, round },
})

describe("지도가 비추는 곳", () => {
  it("표시가 둘이어도 고른 하나만 비춘다", () => {
    expect(focusPoint(scene([me(), spot()], "spot"))).toEqual(gangnam)
    expect(focusPoint(scene([me(), spot()], "me"))).toEqual(park)
  })

  it("비출 표시를 고르지 않았으면 비출 곳이 없다", () => {
    expect(focusPoint(scene([me()], null))).toBeNull()
  })

  it("고른 표시가 지도에 없으면 비출 곳이 없다", () => {
    expect(focusPoint(scene([me()], "spot"))).toBeNull()
  })
})

describe("지도를 옮기는 때", () => {
  it("처음 표시를 올리면 그곳으로 간다", () => {
    expect(shouldReframe(null, scene([me()], "me"), false)).toBe(true)
  })

  it("올린 것이 그대로면 옮기지 않는다", () => {
    expect(shouldReframe(scene([me()], "me"), scene([me()], "me"), false)).toBe(
      false,
    )
  })

  it("비추던 내 위치가 움직이면 지도가 따라간다", () => {
    expect(
      shouldReframe(
        scene([me(park)], "me"),
        scene([me(parkEast)], "me"),
        false,
      ),
    ).toBe(true)
  })

  it("지도를 손으로 옮긴 뒤에는 내 위치가 움직여도 따라가지 않는다", () => {
    expect(
      shouldReframe(scene([me(park)], "me"), scene([me(parkEast)], "me"), true),
    ).toBe(false)
  })

  it("만날 곳을 비추는 동안에는 내 위치가 움직여도 지도는 그대로다", () => {
    expect(
      shouldReframe(
        scene([me(park), spot()], "spot"),
        scene([me(parkEast), spot()], "spot"),
        false,
      ),
    ).toBe(false)
  })

  it("비출 표시를 바꾸면 손으로 옮겨 둔 지도라도 그리로 간다", () => {
    expect(
      shouldReframe(
        scene([me(), spot()], "me"),
        scene([me(), spot()], "spot", 1),
        true,
      ),
    ).toBe(true)
  })

  it("같은 표시를 다시 고르면 손으로 옮겨 둔 지도가 그리로 돌아간다", () => {
    expect(
      shouldReframe(scene([me()], "me", 1), scene([me()], "me", 2), true),
    ).toBe(true)
  })

  it("위치를 놓쳐 비추던 표시가 사라져도 지도는 보던 곳에 그대로 있다", () => {
    expect(shouldReframe(scene([me()], "me"), scene([], "me"), false)).toBe(
      false,
    )
  })

  it("놓쳤던 위치를 다시 잡으면 따라가고, 손으로 옮긴 뒤라면 따라가지 않는다", () => {
    expect(
      shouldReframe(scene([], "me"), scene([me(parkEast)], "me"), false),
    ).toBe(true)
    expect(
      shouldReframe(scene([], "me"), scene([me(parkEast)], "me"), true),
    ).toBe(false)
  })
})
