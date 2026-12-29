import { describe, expect, it } from "vitest"

import {
  readRemoteTarget,
  remotePath,
  remotePlans,
  remoteTargets,
} from "./remoteTargets"

describe("리모컨이 데려다주는 곳", () => {
  it("뒤의 걸음을 채우려면 앞의 걸음이 채워져 있다 — 경로, 조건, 한마디, 출발, 도착 순서다", () => {
    for (const target of remoteTargets) {
      const plan = remotePlans[target]
      if (plan.arrive) expect(plan.depart).toBe(true)
      if (plan.depart) expect(plan.writeNote).toBe(true)
      if (plan.writeNote) expect(plan.setPrize).toBe(true)
      if (plan.setPrize) expect(plan.selectRoute).toBe(true)
    }
  })

  it("받는 사람의 화면은 가는 사람이 준비를 다 마친 약속에서 연다", () => {
    expect(remotePlans.draw).toMatchObject({
      as: "receiver",
      selectRoute: true,
      setPrize: true,
      writeNote: true,
    })
  })

  it("2막의 화면은 가는 사람이 출발까지 누른 약속에서 연다 — 가는 사람은 가는 중 화면으로, 받는 사람은 약속의 링크로", () => {
    expect(remotePlans.onTheWay).toMatchObject({
      as: "traveler",
      depart: true,
      arrive: false,
    })
    expect(remotePlans.coming).toMatchObject({
      as: "receiver",
      depart: true,
      arrive: false,
    })
    expect(remotePath("abc", "onTheWay")).toBe("/m/abc/on-the-way")
    expect(remotePath("abc", "coming")).toBe("/m/abc")
  })

  it("도착 화면은 도착으로 끝낸 약속에서 연다 — 가는 사람은 가는 중 주소 그대로, 받는 사람은 약속의 링크로", () => {
    expect(remotePlans.arrived).toMatchObject({ as: "traveler", arrive: true })
    expect(remotePlans.friendArrived).toMatchObject({
      as: "receiver",
      arrive: true,
    })
    expect(remotePath("abc", "arrived")).toBe("/m/abc/on-the-way")
    expect(remotePath("abc", "friendArrived")).toBe("/m/abc")
  })

  it("1막의 화면으로 갈 때는 출발하지 않은 약속을 만든다", () => {
    for (const target of ["routeChoice", "share", "draw"] as const) {
      expect(remotePlans[target].depart).toBe(false)
    }
  })

  it("가는 사람은 그 걸음의 주소로, 받는 사람은 약속의 링크로 간다", () => {
    expect(remotePath("abc", "share")).toBe("/m/abc/share")
    expect(remotePath("abc", "draw")).toBe("/m/abc")
  })

  it("모르는 곳은 받지 않는다", () => {
    expect(readRemoteTarget("share")).toBe("share")
    expect(readRemoteTarget("admin")).toBeNull()
    expect(readRemoteTarget(null)).toBeNull()
  })
})
