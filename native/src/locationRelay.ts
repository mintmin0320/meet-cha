import type {
  BridgeLocationReading,
  NativeMessage,
  WebMessage,
} from "@meet-cha/bridge"

/**
 * 웹이 위치를 달라고 하면 기기의 위치를 읽어 웹에 넘기는 중계.
 *   · 열라고 하면 권한을 묻고 추적을 연다. 거절하면 거절을 알린다
 *   · 이미 열려 있는데 또 열라고 하면 추적을 새로 열지 않는다 — 마지막 소식만 다시 보낸다
 *     (웹 화면이 새로 떠서 다시 묻는 경우다. 새 화면은 아직 아무것도 모른다)
 *   · 닫으라고 하면 닫는다. 권한을 묻는 사이에 닫으라고 했으면 추적을 열지 않는다
 *
 * 기기의 위치 기능을 받아서 쓰는 건 기기 없이도 이 순서를 시험하려는 것이다.
 */
/** 웹이 보내는 것 가운데 위치에 대한 것 */
export type LocationRequest = Extract<
  WebMessage,
  { type: "location.watch" | "location.unwatch" }
>

/** 앱이 웹에 보내는 것 가운데 위치에 대한 것 */
export type LocationAnswer = Extract<
  NativeMessage,
  { type: "location.reading" }
>

type RelayPort = {
  /** 권한을 묻는다. 이미 답했으면 창 없이 그 답이 온다 */
  ask(): Promise<"granted" | "denied">
  /** 추적을 열고, 닫는 함수를 돌려준다 */
  watch(
    onReading: (reading: BridgeLocationReading) => void,
  ): Promise<() => void>
  send(message: LocationAnswer): void
}

export type LocationRelay = {
  receive(message: LocationRequest): void
  /** 웹 화면이 통째로 다시 떴다. 묻던 쪽이 사라졌으니 닫는다 */
  stop(): void
}

export function createLocationRelay({
  ask,
  watch,
  send,
}: RelayPort): LocationRelay {
  /** 열라는 말을 받을 때마다, 닫을 때마다 바뀐다. 늦게 끝난 옛 일을 가려낸다. */
  let round = 0
  let wanted = false
  let close: (() => void) | null = null
  let last: BridgeLocationReading | null = null

  function tell(reading: BridgeLocationReading) {
    last = reading
    send({ type: "location.reading", reading })
  }

  async function open() {
    wanted = true
    round += 1
    const mine = round

    try {
      const answer = await ask()
      if (mine !== round) return
      if (answer === "denied") {
        tell({ kind: "denied" })
        return
      }

      const stopWatching = await watch((reading) => {
        if (mine === round) tell(reading)
      })
      // 여는 사이에 닫으라고 했다. 방금 연 것을 바로 닫는다.
      if (mine !== round) stopWatching()
      else close = stopWatching
    } catch {
      if (mine === round) tell({ kind: "unavailable" })
    }
  }

  function shut() {
    wanted = false
    round += 1
    close?.()
    close = null
    last = null
  }

  return {
    receive(message) {
      if (message.type === "location.unwatch") {
        shut()
        return
      }
      if (!wanted) {
        void open()
        return
      }
      if (last) send({ type: "location.reading", reading: last })
    },
    stop: shut,
  }
}
