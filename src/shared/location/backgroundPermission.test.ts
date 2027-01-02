import type { NativeMessage, WebMessage } from "@meet-cha/bridge"
import { describe, expect, it } from "vitest"

import { createBackgroundPermissionStore } from "./backgroundPermission"

function setup({ asked = false, inApp = true } = {}) {
  const posted: WebMessage["type"][] = []
  const listeners = new Set<(message: NativeMessage) => void>()
  let remembered = asked
  const store = createBackgroundPermissionStore(
    inApp
      ? {
          post: (message) => posted.push(message.type),
          subscribe(onMessage) {
            listeners.add(onMessage)
            return () => listeners.delete(onMessage)
          },
        }
      : null,
    {
      wasAsked: () => remembered,
      markAsked() {
        remembered = true
      },
    },
  )
  return {
    store,
    posted,
    reply(permission: "granted" | "askable" | "denied") {
      for (const listener of listeners)
        listener({ type: "backgroundPermission.state", permission })
    },
    listening: () => listeners.size,
  }
}

describe("「항상 허용」의 상태", () => {
  it("화면이 쓰기 시작하면 앱에 물어보고, 답이 오기 전에는 모르는 것이다", () => {
    const { store, posted, reply } = setup()
    store.subscribe(() => {})
    expect(posted).toEqual(["backgroundPermission.check"])
    expect(store.getSnapshot()).toBe("unknown")
    reply("askable")
    expect(store.getSnapshot()).toBe("askable")
  })

  it("브라우저에서는 늘 모르는 것이다 — 안내가 뜨지 않는다", () => {
    const { store } = setup({ inApp: false })
    store.subscribe(() => {})
    expect(store.getSnapshot()).toBe("unknown")
  })

  it("묻는 동안에는 안내가 내려가고, 답이 오면 그 답이 된다", () => {
    const { store, posted, reply } = setup()
    store.subscribe(() => {})
    reply("askable")
    store.ask()
    expect(posted).toContain("backgroundPermission.ask")
    expect(store.getSnapshot()).toBe("unknown")
    reply("denied")
    expect(store.getSnapshot()).toBe("denied")
  })

  it("물은 적이 있으면 앱이 「아직 묻지 않았다」고 해도 거절한 것이다 — 안내를 되풀이하지 않는다", () => {
    const { store, reply } = setup({ asked: true })
    store.subscribe(() => {})
    reply("askable")
    expect(store.getSnapshot()).toBe("denied")
  })

  it("한 번 물으면 그것을 적어 둔다 — 앱을 다시 켜서 「아직 묻지 않았다」가 와도 거절한 것이다", () => {
    const { store, reply } = setup()
    store.subscribe(() => {})
    reply("askable")
    store.ask()
    reply("askable")
    expect(store.getSnapshot()).toBe("denied")
  })

  it("설정에서 허락하고 돌아오면 허락한 것이 된다", () => {
    const { store, reply } = setup({ asked: true })
    store.subscribe(() => {})
    reply("denied")
    reply("granted")
    expect(store.getSnapshot()).toBe("granted")
  })

  it("쓰는 화면이 모두 떠나면 그만 듣고, 돌아오면 다시 물어본다", () => {
    const { store, posted, reply, listening } = setup()
    const leave = store.subscribe(() => {})
    reply("granted")
    leave()
    expect(listening()).toBe(0)
    expect(posted.at(-1)).toBe("backgroundPermission.unwatch")
    expect(store.getSnapshot()).toBe("unknown")
    store.subscribe(() => {})
    expect(posted).toEqual([
      "backgroundPermission.check",
      "backgroundPermission.unwatch",
      "backgroundPermission.check",
    ])
  })
})
