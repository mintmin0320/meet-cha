import type { BridgeBackgroundPermission } from "@meet-cha/bridge"
import { describe, expect, it } from "vitest"

import { createPermissionRelay } from "./permissionRelay"

function setup(first: BridgeBackgroundPermission | "broken" = "askable") {
  let current = first
  let asked = 0
  let opened = 0
  let answer: ((value: BridgeBackgroundPermission) => void) | null = null
  const sent: BridgeBackgroundPermission[] = []
  let tick: (() => void) | null = null
  let timers = 0
  const relay = createPermissionRelay({
    async read() {
      if (current === "broken") throw new Error("읽지 못했다")
      return current
    },
    ask() {
      asked += 1
      if (current === "broken") return Promise.reject(new Error("묻지 못했다"))
      return new Promise((resolve) => {
        answer = resolve
      })
    },
    async openSettings() {
      opened += 1
    },
    send: (message) => sent.push(message.permission),
    every(run) {
      tick = run
      timers += 1
      return () => {
        timers -= 1
        tick = null
      }
    },
  })
  return {
    relay,
    sent,
    counts: () => ({ asked, opened }),
    change(value: BridgeBackgroundPermission) {
      current = value
    },
    answer: (value: BridgeBackgroundPermission) => answer?.(value),
    /** 다시 읽을 때가 됐다 */
    async recheck() {
      tick?.()
      await new Promise((resolve) => setTimeout(resolve, 0))
    },
    rechecking: () => tick !== null,
    timers: () => timers,
  }
}

describe("「항상 허용」을 중계한다", () => {
  it("알려 달라고 하면 지금 상태만 답하고 기기의 창은 띄우지 않는다", async () => {
    const { relay, sent, counts } = setup("askable")
    await relay.receive({ type: "backgroundPermission.check" })
    expect(sent).toEqual(["askable"])
    expect(counts().asked).toBe(0)
  })

  it("물어 달라고 하면 기기의 창을 띄우고 그 답을 알린다", async () => {
    const { relay, sent, counts, answer } = setup()
    const done = relay.receive({ type: "backgroundPermission.ask" })
    answer("granted")
    await done
    expect(counts().asked).toBe(1)
    expect(sent).toEqual(["granted"])
  })

  it("기기가 고르기 전에 거절로 답해도, 그 뒤에 허락하면 허락으로 바로잡는다", async () => {
    const { relay, sent, change, answer, recheck, rechecking } = setup()
    const done = relay.receive({ type: "backgroundPermission.ask" })
    change("denied")
    answer("denied")
    await done
    await recheck()
    expect(sent).toEqual(["denied"])

    change("granted")
    await recheck()
    expect(sent).toEqual(["denied", "granted"])
    expect(rechecking()).toBe(false)
  })

  it("쓰는 화면이 없다고 하면 더 읽지 않는다 — 여러 번 거절했어도 도는 것이 남지 않는다", async () => {
    const { relay, timers } = setup("denied")
    await relay.receive({ type: "backgroundPermission.check" })
    await relay.receive({ type: "backgroundPermission.check" })
    expect(timers()).toBe(1)
    await relay.receive({ type: "backgroundPermission.unwatch" })
    expect(timers()).toBe(0)
  })

  it("창이 떠 있는 동안 화면이 새로 떠서 물어봐도, 고른 답만 알린다", async () => {
    const { relay, sent, answer } = setup("askable")
    const done = relay.receive({ type: "backgroundPermission.ask" })
    relay.stop()
    await relay.receive({ type: "backgroundPermission.check" })
    expect(sent).toEqual([])
    answer("granted")
    await done
    expect(sent).toEqual(["granted"])
  })

  it("화면이 새로 떴으면 더 읽지 않는다", async () => {
    const { relay, rechecking } = setup("denied")
    await relay.receive({ type: "backgroundPermission.check" })
    expect(rechecking()).toBe(true)
    relay.stop()
    expect(rechecking()).toBe(false)
  })

  it("답을 기다리는 동안 앱이 앞으로 와도 옛 상태를 알리지 않는다", async () => {
    const { relay, sent, answer } = setup("askable")
    const done = relay.receive({ type: "backgroundPermission.ask" })
    await relay.resumed()
    expect(sent).toEqual([])
    answer("denied")
    await done
    expect(sent).toEqual(["denied"])
  })

  it("설정에서 바꾸고 돌아오면 새 상태를 알린다", async () => {
    const { relay, sent, counts, change } = setup("denied")
    await relay.receive({ type: "backgroundPermission.check" })
    await relay.receive({ type: "backgroundPermission.openSettings" })
    change("granted")
    await relay.resumed()
    expect(counts().opened).toBe(1)
    expect(sent).toEqual(["denied", "granted"])
  })

  it("알려 달라고 한 적 없거나 화면이 새로 떴으면, 앱이 앞으로 와도 알리지 않는다", async () => {
    const { relay, sent } = setup("granted")
    await relay.resumed()
    await relay.receive({ type: "backgroundPermission.check" })
    relay.stop()
    await relay.resumed()
    expect(sent).toEqual(["granted"])
  })

  it("상태를 못 읽으면 답하지 않고, 묻지 못했으면 거절로 친다", async () => {
    const { relay, sent } = setup("broken")
    await relay.receive({ type: "backgroundPermission.check" })
    expect(sent).toEqual([])
    await relay.receive({ type: "backgroundPermission.ask" })
    expect(sent).toEqual(["denied"])
  })
})
