/**
 * 화면을 언제 서버에서 다시 받을지 정한다.
 *   · 보이는 동안에만 받는다
 *   · **서버에 닿는 것을 확인하고 받는다.** 닿지 않는데 받으면 Next 가 페이지를 통째로 다시 열다 실패해,
 *     보고 있던 화면까지 사라진다. 기기가 「연결됨」이라고 해도 통신이 안 되는 곳이 있어 직접 물어본다
 *   · 닿지 않으면 보던 화면을 두고, 잠시 뒤 다시 물어본다
 *
 * 브라우저의 것을 받아서 쓰는 건 브라우저 없이도 규칙을 시험하려는 것이다.
 */
export const RETRY_MS = 3_000

type RefresherPort = {
  isVisible(): boolean
  /** 서버에 닿는가 */
  reaches(): Promise<boolean>
  refresh(): void
  setTimer(run: () => void, delayMs: number): unknown
  clearTimer(timer: unknown): void
}

export type ScreenRefresher = {
  /** 받을 때가 됐다. 이미 물어보고 있으면 그것으로 친다 */
  ask(): void
  stop(): void
}

export function createScreenRefresher({
  isVisible,
  reaches,
  refresh,
  setTimer,
  clearTimer,
}: RefresherPort): ScreenRefresher {
  let asking = false
  let stopped = false
  let timer: unknown = null

  async function ask() {
    if (asking || stopped || !isVisible()) return
    if (timer !== null) clearTimer(timer)
    timer = null

    asking = true
    const reached = await reaches().catch(() => false)
    asking = false
    // 물어보는 사이 화면을 떠났거나 가렸을 수 있다. 다시 보이면 또 묻는다.
    if (stopped || !isVisible()) return

    if (reached) refresh()
    else timer = setTimer(() => void ask(), RETRY_MS)
  }

  return {
    ask: () => void ask(),
    stop() {
      stopped = true
      if (timer !== null) clearTimer(timer)
      timer = null
    },
  }
}
