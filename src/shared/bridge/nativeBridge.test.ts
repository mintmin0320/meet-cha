import {
  NATIVE_EVENT,
  writeMessage,
  type NativeMessage,
} from "@meet-cha/bridge"
import { describe, expect, it } from "vitest"

import { findNativeBridge, type BridgeWindow } from "./nativeBridge"

/** 앱 껍데기 안의 창을 흉내 낸다. 웹이 보낸 글자를 모으고, 앱이 사건을 일으킬 수 있다. */
function appWindow() {
  const posted: string[] = []
  const listeners = new Map<string, Set<(event: Event) => void>>()
  const target: BridgeWindow = {
    ReactNativeWebView: { postMessage: (message) => posted.push(message) },
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, new Set())
      listeners.get(type)?.add(listener)
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener)
    },
  }

  return {
    target,
    posted,
    /** 앱이 웹에 건넨다 */
    fromNative(detail: unknown, type = NATIVE_EVENT) {
      const event = { type, detail } as unknown as Event
      for (const listener of listeners.get(type) ?? []) listener(event)
    },
    listenerCount: () => listeners.get(NATIVE_EVENT)?.size ?? 0,
  }
}

const denied: NativeMessage = {
  type: "location.reading",
  reading: { kind: "denied" },
}

describe("앱 안인가", () => {
  it("브라우저에는 다리가 없다", () => {
    const browser: BridgeWindow = {
      addEventListener() {},
      removeEventListener() {},
    }

    expect(findNativeBridge(browser)).toBeNull()
  })

  it("서버에서 그릴 때는 창이 없다 — 다리도 없다", () => {
    expect(findNativeBridge(undefined)).toBeNull()
  })

  it("앱 껍데기의 웹뷰 안이면 다리가 있다", () => {
    expect(findNativeBridge(appWindow().target)).not.toBeNull()
  })
})

describe("다리로 말하기", () => {
  it("웹이 보낸 메시지는 글자로 앱에 건너간다", () => {
    const { target, posted } = appWindow()

    findNativeBridge(target)?.post({ type: "location.watch" })

    expect(posted).toEqual([writeMessage({ type: "location.watch" })])
  })

  it("앱이 보낸 메시지를 구독한 쪽이 받는다", () => {
    const { target, fromNative } = appWindow()
    const received: NativeMessage[] = []
    findNativeBridge(target)?.subscribe((message) => received.push(message))

    fromNative(writeMessage(denied))

    expect(received).toEqual([denied])
  })

  it("모양이 틀리거나 모르는 메시지는 버려진다 — 구독한 쪽은 아무것도 모른다", () => {
    const { target, fromNative } = appWindow()
    const received: NativeMessage[] = []
    findNativeBridge(target)?.subscribe((message) => received.push(message))

    fromNative(JSON.stringify({ type: "steps.count", steps: 10 }))
    fromNative("{")
    fromNative(undefined)
    fromNative({ type: "location.reading", reading: { kind: "denied" } })

    expect(received).toEqual([])
  })

  it("화면 안의 다른 틀이 보내는 message 사건은 다리의 메시지가 아니다", () => {
    const { target, fromNative } = appWindow()
    const received: NativeMessage[] = []
    findNativeBridge(target)?.subscribe((message) => received.push(message))

    fromNative(writeMessage(denied), "message")

    expect(received).toEqual([])
  })

  it("구독을 끊으면 더 받지 않는다", () => {
    const { target, fromNative, listenerCount } = appWindow()
    const received: NativeMessage[] = []
    const stop = findNativeBridge(target)?.subscribe((message) =>
      received.push(message),
    )

    stop?.()
    fromNative(writeMessage(denied))

    expect(received).toEqual([])
    expect(listenerCount()).toBe(0)
  })
})
