import type {
  BridgeBackgroundPermission,
  NativeMessage,
  WebMessage,
} from "@meet-cha/bridge"

/**
 * 「항상 허용」을 웹과 기기 사이에서 중계한다. 까닭을 알리는 화면은 웹이 그린다.
 *   · 웹이 알려 달라고 하면 지금 상태만 답한다 — 묻지 않는다
 *   · 웹이 물어 달라고 해야 기기의 창이 뜬다
 *   · 허락받기 전에는 상태를 계속 다시 읽어, 바뀌면 알린다. 기기의 창은 떠도 닫혀도 앱에 신호를 주지
 *     않고, 고르기 전에 거절로 답하기도 한다(iOS 27 시뮬레이터에서 봤다)
 *   · 앱이 다시 앞으로 오면 바로 다시 읽는다 — 설정에서 바꾸고 돌아왔을 수 있다
 *   · 알려 달라고 한 적 없는 화면에는 알리지 않는다
 */
export type PermissionRequest = Extract<
  WebMessage,
  { type: `backgroundPermission.${string}` }
>

/** 허락받기 전에 상태를 다시 읽는 간격 */
export const RECHECK_MS = 1_000

type PermissionPort = {
  read(): Promise<BridgeBackgroundPermission>
  ask(): Promise<BridgeBackgroundPermission>
  openSettings(): Promise<void>
  send(
    message: Extract<NativeMessage, { type: "backgroundPermission.state" }>,
  ): void
  /** 되풀이해 부른다. 그만두는 함수를 돌려준다 */
  every(run: () => void, intervalMs: number): () => void
}

export type PermissionRelay = {
  receive(message: PermissionRequest): Promise<void>
  /** 앱이 다시 앞으로 왔다 */
  resumed(): Promise<void>
  /** 웹 화면이 통째로 다시 떴다. 알려 달라던 쪽이 사라졌다 */
  stop(): void
}

export function createPermissionRelay({
  read,
  ask,
  openSettings,
  send,
  every,
}: PermissionPort): PermissionRelay {
  let wanted = false
  /** 물어 달라고 해 놓고 답을 기다린다. 그 사이에 읽은 옛 상태는 알리지 않는다 */
  let asking = false
  let last: BridgeBackgroundPermission | null = null
  let stopRechecking: (() => void) | null = null

  function tell(permission: BridgeBackgroundPermission) {
    if (!wanted) return
    last = permission
    send({ type: "backgroundPermission.state", permission })

    if (permission === "granted") rest()
    else stopRechecking ??= every(() => void recheck(), RECHECK_MS)
  }

  function rest() {
    stopRechecking?.()
    stopRechecking = null
  }

  /** 다시 읽어 바뀌었으면 알린다. 못 읽었으면 다음에 또 읽는다 */
  async function recheck() {
    if (!wanted || asking) return
    const permission = await read().catch(() => null)
    if (permission && permission !== last && !asking) tell(permission)
  }

  function stop() {
    wanted = false
    last = null
    rest()
  }

  return {
    async receive(message) {
      if (message.type === "backgroundPermission.unwatch") {
        stop()
        return
      }
      if (message.type === "backgroundPermission.openSettings") {
        await openSettings().catch(() => {})
        return
      }
      wanted = true
      if (message.type === "backgroundPermission.check") {
        // 상태를 못 읽는 기기에서는 답하지 않는다. 웹은 안내 없이 그대로 간다.
        const permission = await read().catch(() => null)
        if (permission && !asking) tell(permission)
        return
      }
      asking = true
      // 묻지 못했으면 허락받지 못한 것이다.
      const answer = await ask().catch(() => "denied" as const)
      asking = false
      tell(answer)
    },
    resumed: recheck,
    stop,
  }
}
