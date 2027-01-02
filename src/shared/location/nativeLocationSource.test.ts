import type { NativeMessage, WebMessage } from "@meet-cha/bridge"
import { describe, expect, it } from "vitest"

import type { NativeBridge } from "../bridge/nativeBridge"

import { createLocationStore } from "./locationStore"
import { createNativeLocationSource } from "./nativeLocationSource"

/** 손으로 움직이는 다리. 웹이 보낸 것을 모으고, 앱이 보낸 것처럼 건넬 수 있다. */
function fakeBridge() {
  const posted: WebMessage[] = []
  const listeners = new Set<(message: NativeMessage) => void>()
  const bridge: NativeBridge = {
    post: (message) => posted.push(message),
    subscribe(onMessage) {
      listeners.add(onMessage)
      return () => listeners.delete(onMessage)
    },
  }

  return {
    bridge,
    posted,
    fromNative(
      reading: Extract<NativeMessage, { type: "location.reading" }>["reading"],
    ) {
      for (const listener of [...listeners])
        listener({ type: "location.reading", reading })
    },
  }
}

const cityHall = {
  coordinates: { longitude: 126.978, latitude: 37.566 },
  accuracyMeters: 12,
}

describe("앱 껍데기가 읽어 주는 위치", () => {
  it("네이티브가 보낸 위치는 위치 저장소에 브라우저의 위치와 같은 상태로 들어간다", () => {
    const { bridge, fromNative } = fakeBridge()
    const store = createLocationStore(createNativeLocationSource(bridge))
    store.subscribe(() => {})

    fromNative({ kind: "fix", fix: cityHall })

    expect(store.getSnapshot()).toEqual({
      permission: "granted",
      fix: cityHall,
    })
  })

  it("네이티브가 거절·못 씀을 알리면 저장소도 그 상태가 된다", () => {
    const { bridge, fromNative } = fakeBridge()
    const store = createLocationStore(createNativeLocationSource(bridge))
    store.subscribe(() => {})

    fromNative({ kind: "denied" })
    expect(store.getSnapshot()).toEqual({ permission: "denied" })

    fromNative({ kind: "unavailable" })
    expect(store.getSnapshot()).toEqual({ permission: "unavailable" })
  })

  it("위치를 쓰는 화면이 뜨면 네이티브에 추적을 열라는 메시지가 한 번 간다 — 화면이 둘이어도 한 번이다", () => {
    const { bridge, posted } = fakeBridge()
    const store = createLocationStore(createNativeLocationSource(bridge))

    store.subscribe(() => {})
    store.subscribe(() => {})

    expect(posted).toEqual([{ type: "location.watch" }])
  })

  it("위치를 쓰는 화면이 모두 닫히면 네이티브에 추적을 닫으라는 메시지가 간다", () => {
    const { bridge, posted } = fakeBridge()
    const store = createLocationStore(createNativeLocationSource(bridge))
    const leaveFirst = store.subscribe(() => {})
    const leaveSecond = store.subscribe(() => {})

    leaveFirst()
    expect(posted).toEqual([{ type: "location.watch" }])

    leaveSecond()
    expect(posted).toEqual([
      { type: "location.watch" },
      { type: "location.unwatch" },
    ])
  })

  it("추적을 닫은 뒤 늦게 온 위치는 받지 않는다", () => {
    const { bridge, fromNative } = fakeBridge()
    const store = createLocationStore(createNativeLocationSource(bridge))
    const leave = store.subscribe(() => {})

    leave()
    fromNative({ kind: "fix", fix: cityHall })

    expect(store.getSnapshot()).toEqual({ permission: "unasked" })
  })

  it("화면이 다시 뜨면 추적을 다시 열라고 한다", () => {
    const { bridge, posted } = fakeBridge()
    const store = createLocationStore(createNativeLocationSource(bridge))

    store.subscribe(() => {})()
    store.subscribe(() => {})

    expect(posted.map((message) => message.type)).toEqual([
      "location.watch",
      "location.unwatch",
      "location.watch",
    ])
  })
})
