import type { NativeBridge } from "../bridge/nativeBridge"

/**
 * 화면이 꺼진 동안에도 위치를 읽어도 되는가(기기의 「항상 허용」). 앱 안에서만 답이 있다 —
 * 브라우저에서는 늘 `unknown` 이고, 화면은 아무것도 띄우지 않는다.
 *
 * iOS 는 한 번만 묻는다. 그런데 앱이 새로 뜨면 이미 거절한 사람도 「아직 묻지 않았다」로 온다.
 * 그래서 물었다는 것을 이 기기에 적어 두고, 물은 적이 있으면 거절한 것으로 본다.
 */
export type BackgroundPermission =
  /** 답이 없다. 앱이 아니거나, 아직 안 왔거나, 지금 묻고 있다 */
  "unknown" | "granted" | "askable" | "denied"

/** 물었다는 것을 적어 두는 곳. 앱을 지우면 같이 지워져야 한다 — 권한도 그때 처음으로 돌아간다. */
export type AskedMemory = {
  wasAsked(): boolean
  markAsked(): void
}

export type BackgroundPermissionStore = {
  subscribe(onChange: () => void): () => void
  getSnapshot(): BackgroundPermission
  getServerSnapshot(): BackgroundPermission
  /** 기기의 창을 띄운다. 까닭을 알린 뒤에만 부른다 */
  ask(): void
  openSettings(): void
}

export function createBackgroundPermissionStore(
  bridge: NativeBridge | null,
  memory: AskedMemory,
): BackgroundPermissionStore {
  const listeners = new Set<() => void>()
  let state: BackgroundPermission = "unknown"
  let stopListening: (() => void) | null = null

  function change(next: BackgroundPermission) {
    if (next === state) return
    state = next
    for (const listener of [...listeners]) listener()
  }

  return {
    subscribe(onChange) {
      const listener = () => onChange()
      listeners.add(listener)
      if (listeners.size === 1 && bridge) {
        stopListening = bridge.subscribe((message) => {
          if (message.type !== "backgroundPermission.state") return
          change(
            message.permission === "askable" && memory.wasAsked()
              ? "denied"
              : message.permission,
          )
        })
        bridge.post({ type: "backgroundPermission.check" })
      }

      return () => {
        if (!listeners.delete(listener) || listeners.size > 0) return
        stopListening?.()
        stopListening = null
        bridge?.post({ type: "backgroundPermission.unwatch" })
        // 떠나 있는 사이에 바뀔 수 있다. 돌아오면 다시 묻는다.
        state = "unknown"
      }
    },
    getSnapshot: () => state,
    getServerSnapshot: () => "unknown",
    ask() {
      memory.markAsked()
      change("unknown")
      bridge?.post({ type: "backgroundPermission.ask" })
    },
    openSettings() {
      bridge?.post({ type: "backgroundPermission.openSettings" })
    },
  }
}
