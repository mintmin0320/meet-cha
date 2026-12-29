import type { BridgeLocationReading, NativeMessage } from "@meet-cha/bridge"
import { describe, expect, it } from "vitest"

import { createLocationRelay } from "./locationRelay"

const cityHall: BridgeLocationReading = {
  kind: "fix",
  fix: {
    coordinates: { longitude: 126.978, latitude: 37.566 },
    accuracyMeters: 12,
  },
}
const oneStep: BridgeLocationReading = {
  kind: "fix",
  fix: {
    coordinates: { longitude: 126.979, latitude: 37.566 },
    accuracyMeters: 12,
  },
}

/** 기다리던 일들이 끝날 때까지 한 박자 쉰다. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

/** 손으로 움직이는 기기. 권한의 답을 정하고, 위치를 흘려보낸다. */
function setup({ answer = "granted" as "granted" | "denied" } = {}) {
  const sent: NativeMessage["reading"][] = []
  let asked = 0
  let opened = 0
  let closed = 0
  let emit: ((reading: BridgeLocationReading) => void) | null = null
  /** 권한 창이 떠 있는 동안 멈춰 두려면 여기에 넣는다 */
  let hold: Promise<void> | null = null

  const relay = createLocationRelay({
    async ask() {
      asked += 1
      if (hold) await hold
      return answer
    },
    async watch(onReading) {
      opened += 1
      emit = onReading
      return () => {
        closed += 1
        emit = null
      }
    },
    send: (message) => sent.push(message.reading),
  })

  return {
    relay,
    sent,
    counts: () => ({ asked, opened, closed }),
    device: (reading: BridgeLocationReading) => emit?.(reading),
    /** 권한 창을 띄워 둔다. 돌려받은 함수를 부르면 답한다 */
    holdAsk() {
      let release = () => {}
      hold = new Promise((resolve) => {
        release = resolve
      })
      return release
    },
  }
}

describe("기기의 위치를 웹에 넘긴다", () => {
  it("웹이 열라고 하면 권한을 묻고 추적을 열어, 기기가 읽은 위치를 그대로 보낸다", async () => {
    const { relay, sent, counts, device } = setup()

    relay.receive({ type: "location.watch" })
    await settle()
    device(cityHall)
    device(oneStep)

    expect(counts()).toEqual({ asked: 1, opened: 1, closed: 0 })
    expect(sent).toEqual([cityHall, oneStep])
  })

  it("권한을 거절하면 추적을 열지 않고 거절을 알린다", async () => {
    const { relay, sent, counts } = setup({ answer: "denied" })

    relay.receive({ type: "location.watch" })
    await settle()

    expect(counts().opened).toBe(0)
    expect(sent).toEqual([{ kind: "denied" }])
  })

  it("웹이 닫으라고 하면 추적을 닫는다 — 그 뒤에는 아무것도 보내지 않는다", async () => {
    const { relay, sent, counts, device } = setup()

    relay.receive({ type: "location.watch" })
    await settle()
    relay.receive({ type: "location.unwatch" })
    device(cityHall)

    expect(counts().closed).toBe(1)
    expect(sent).toEqual([])
  })

  it("이미 열려 있는데 또 열라고 하면 추적을 새로 열지 않고 마지막 위치를 다시 보낸다 — 새로 뜬 웹 화면은 아직 모른다", async () => {
    const { relay, sent, counts, device } = setup()

    relay.receive({ type: "location.watch" })
    await settle()
    device(cityHall)
    relay.receive({ type: "location.watch" })
    await settle()

    expect(counts()).toEqual({ asked: 1, opened: 1, closed: 0 })
    expect(sent).toEqual([cityHall, cityHall])
  })

  it("권한 창이 떠 있는 사이에 닫으라고 했으면 추적을 열지 않는다", async () => {
    const { relay, sent, counts, holdAsk } = setup()
    const answerNow = holdAsk()

    relay.receive({ type: "location.watch" })
    relay.receive({ type: "location.unwatch" })
    answerNow()
    await settle()

    expect(counts().opened).toBe(0)
    expect(sent).toEqual([])
  })

  it("추적을 여는 사이에 웹 화면이 통째로 다시 뜨면, 방금 연 추적을 바로 닫는다", async () => {
    const sent: NativeMessage["reading"][] = []
    let closed = 0
    let opened = () => {}
    const relay = createLocationRelay({
      ask: async () => "granted",
      watch: () =>
        new Promise((resolve) => {
          opened = () => resolve(() => void (closed += 1))
        }),
      send: (message) => sent.push(message.reading),
    })

    relay.receive({ type: "location.watch" })
    await settle()
    relay.stop()
    opened()
    await settle()

    expect(closed).toBe(1)
    expect(sent).toEqual([])
  })

  it("닫았다가 다시 열라고 하면 추적을 새로 연다", async () => {
    const { relay, sent, counts, device } = setup()

    relay.receive({ type: "location.watch" })
    await settle()
    relay.receive({ type: "location.unwatch" })
    relay.receive({ type: "location.watch" })
    await settle()
    device(oneStep)

    expect(counts()).toEqual({ asked: 2, opened: 2, closed: 1 })
    expect(sent).toEqual([oneStep])
  })

  it("거절당한 뒤 다시 열라고 하면 거절을 다시 알린다 — 추적은 열리지 않는다", async () => {
    const { relay, sent, counts } = setup({ answer: "denied" })

    relay.receive({ type: "location.watch" })
    await settle()
    relay.receive({ type: "location.watch" })
    await settle()

    expect(counts().opened).toBe(0)
    expect(sent).toEqual([{ kind: "denied" }, { kind: "denied" }])
  })

  it("웹 화면이 통째로 다시 뜨면 추적을 닫는다", async () => {
    const { relay, counts, device, sent } = setup()

    relay.receive({ type: "location.watch" })
    await settle()
    relay.stop()
    device(cityHall)

    expect(counts().closed).toBe(1)
    expect(sent).toEqual([])
  })

  it("기기가 위치 기능을 내주지 못하면 못 씀을 알린다", async () => {
    const sent: NativeMessage["reading"][] = []
    const relay = createLocationRelay({
      ask: async () => "granted",
      watch: async () => {
        throw new Error("위치 서비스가 꺼져 있다")
      },
      send: (message) => sent.push(message.reading),
    })

    relay.receive({ type: "location.watch" })
    await settle()

    expect(sent).toEqual([{ kind: "unavailable" }])
  })
})
