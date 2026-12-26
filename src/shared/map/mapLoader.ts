/**
 * 지도 불러오기 — 지도 스크립트를 **한 번만** 불러오고, 화면은 그 결과를 구독만 한다.
 *
 * 지도는 바깥 서비스의 스크립트라 못 불러올 수 있다. 그때도 화면은 떠야 하므로
 * 실패를 던지지 않고 상태로 전한다 — 지도 자리만 비고 나머지는 그대로다.
 *
 * 스크립트를 실제로 어떻게 불러오는지는 `MapScript` 만 안다.
 */

export type MapLoadState =
  /** 아직 지도를 쓰는 화면이 없다 */
  | "idle"
  | "loading"
  | "ready"
  /** 못 불러왔다. 화면을 새로 열기 전에는 다시 시도하지 않는다 */
  | "failed"

/** 지도 스크립트를 불러오고, 쓸 수 있게 됐는지를 한 번 알린다. */
export type MapScript = (onDone: (ok: boolean) => void) => void

export type MapLoader = {
  subscribe(onChange: () => void): () => void
  getSnapshot(): MapLoadState
  getServerSnapshot(): MapLoadState
}

export function createMapLoader(loadScript: MapScript): MapLoader {
  const listeners = new Set<() => void>()
  let state: MapLoadState = "idle"

  function settle(ok: boolean) {
    // 답은 한 번만 받는다. 뒤늦게 온 두 번째 답이 결과를 뒤집지 못한다.
    if (state !== "loading") return
    state = ok ? "ready" : "failed"
    for (const listener of [...listeners]) listener()
  }

  return {
    subscribe(onChange) {
      // 같은 함수를 두 화면이 넘겨도 따로 세도록 감싼다.
      const listener = () => onChange()
      listeners.add(listener)

      // 첫 화면이 구독할 때 불러오기 시작한다. 화면이 떠나도 멈추지 않는다 — 다음 화면이 그대로 쓴다.
      if (state === "idle") {
        state = "loading"
        loadScript(settle)
      }

      return () => {
        listeners.delete(listener)
      }
    },
    getSnapshot: () => state,
    getServerSnapshot: () => "idle",
  }
}
