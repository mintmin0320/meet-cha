import type { Coordinates } from "./coordinates"

/**
 * 위치 저장소 — 현재 위치를 **한곳에서** 추적하고, 화면은 구독만 한다.
 *
 * 화면마다 추적을 따로 열면 권한을 여러 번 묻고 배터리를 여러 배로 쓴다. 그래서 추적은
 * 첫 화면이 구독할 때 하나만 열고, 마지막 화면이 떠나면 닫는다.
 *
 * 위치가 어디서 오는지는 출처(`LocationSource`)만 안다. 지금은 브라우저에서 오고,
 * 앱이 되면 네이티브에서 온다 — 그때도 저장소와 화면은 그대로다.
 */

/** 한 번 읽은 위치. */
export type LocationFix = {
  coordinates: Coordinates
  /** 이 반경 안에 있다는 뜻. 클수록 덜 정확하다. */
  accuracyMeters: number
}

/** 출처가 저장소에 전하는 소식. */
export type LocationReading =
  | { kind: "fix"; fix: LocationFix }
  /** 사용자가 권한을 거절했다 */
  | { kind: "denied" }
  /** 기기가 위치를 주지 못한다 — 기능이 없거나, 못 잡았거나, 너무 오래 걸렸다 */
  | { kind: "unavailable" }

export type LocationSource = {
  /** 추적을 열고, 닫는 함수를 돌려준다. */
  watch(onReading: (reading: LocationReading) => void): () => void
}

/**
 * 화면이 보는 상태. **위치는 허락된 동안에만 있다** — 거절됐는데 위치가 있는 상태는 만들 수 없다.
 */
export type LocationState =
  /** 아직 답이 없다. 묻는 중이거나, 아무 화면도 위치를 쓰지 않는다 */
  | { permission: "unasked" }
  | { permission: "granted"; fix: LocationFix }
  | { permission: "denied" }
  | { permission: "unavailable" }

export type LocationStore = {
  subscribe(onChange: () => void): () => void
  getSnapshot(): LocationState
  getServerSnapshot(): LocationState
}

// 상태마다 객체를 하나만 둔다. 같은 상태면 같은 객체라 화면이 다시 그려지지 않는다.
const UNASKED: LocationState = { permission: "unasked" }
const DENIED: LocationState = { permission: "denied" }
const UNAVAILABLE: LocationState = { permission: "unavailable" }

function isSameFix(a: LocationFix, b: LocationFix): boolean {
  return (
    a.coordinates.longitude === b.coordinates.longitude &&
    a.coordinates.latitude === b.coordinates.latitude &&
    a.accuracyMeters === b.accuracyMeters
  )
}

function nextState(state: LocationState, reading: LocationReading) {
  if (reading.kind === "denied") return DENIED
  if (reading.kind === "unavailable") return UNAVAILABLE
  if (state.permission === "granted" && isSameFix(state.fix, reading.fix))
    return state
  return { permission: "granted", fix: reading.fix } satisfies LocationState
}

export function createLocationStore(source: LocationSource): LocationStore {
  const listeners = new Set<() => void>()
  let state = UNASKED
  let stopWatching: (() => void) | null = null
  /** 추적을 열 때마다 바뀐다. 닫힌 추적이 뒤늦게 보낸 소식을 가려낸다. */
  let watchRound = 0

  function open() {
    watchRound += 1
    const round = watchRound
    stopWatching = source.watch((reading) => {
      if (round !== watchRound) return

      const next = nextState(state, reading)
      if (next === state) return
      state = next
      for (const listener of [...listeners]) listener()
    })
  }

  function close() {
    watchRound += 1
    stopWatching?.()
    stopWatching = null
    // 낡은 위치를 지금 위치처럼 보여 주지 않는다. 거절·못 씀은 다시 물어도 같아서 남긴다.
    if (state.permission === "granted") state = UNASKED
  }

  return {
    subscribe(onChange) {
      // 같은 함수를 두 화면이 넘겨도 따로 세도록 감싼다.
      const listener = () => onChange()
      listeners.add(listener)
      if (listeners.size === 1) open()

      return () => {
        if (!listeners.delete(listener)) return
        if (listeners.size === 0) close()
      }
    },
    getSnapshot: () => state,
    getServerSnapshot: () => UNASKED,
  }
}
