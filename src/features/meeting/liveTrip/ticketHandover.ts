import type { WebMessage } from "@meet-cha/bridge"

/**
 * 올리기 표를 서버에서 받아 앱에 넘긴다. 앱이 아니면(다리가 없으면) 아무것도 하지 않는다 —
 * 브라우저는 표를 받지도 않는다.
 *   · 표는 받을 때마다 새것이고 옛것은 막힌다. 그래서 **받은 표는 화면을 떠났어도 반드시 넘긴다** —
 *     안 넘기면 앱이 막힌 표를 들고 있게 된다
 *   · 같은 까닭으로 한 번에 하나씩 한다. 둘이 엇갈리면 먼저 받은(막힌) 표가 나중에 넘어간다
 *   · 서버가 준 답이 오다가 끊긴 채 화면을 떠나면 앱에는 막힌 표가 남는다. 앱이 그 표로 올리다 막히면 버리고 새로 달라고 한다
 *   · 앱이 표가 없다고 하면(막혀서 버렸다) 가는 중인 동안 새로 받아 넘긴다
 *   · 못 받으면(잠깐 끊겼다) 잠시 뒤 다시 받는다. 서버가 안 된다고 하면 그만둔다
 */

const RETRY_MS = 5_000

type HandoverPort = {
  /** 앱에 보낸다. 앱이 아니면 null */
  post: ((message: WebMessage) => void) | null
  /** 서버에 표를 달라고 한다. 줄 수 없다고 하면 null, 닿지 못했으면 던진다 */
  ask(meetingId: string): Promise<string | null>
  /** 앱이 표가 없다고 할 때마다 부른다. 그만 듣는 함수를 돌려준다 */
  onMissing(listener: () => void): () => void
  setTimer(run: () => void, delayMs: number): unknown
  clearTimer(timer: unknown): void
}

export type TicketHandover = {
  /** 가는 중이다. 돌려받은 함수를 부르면 더 시도하지 않는다 */
  handOver(meetingId: string): () => void
  /** 가는 중이 끝났다. 앱이 표를 지운다 */
  drop(meetingId: string): void
}

export function createTicketHandover({
  post,
  ask,
  onMissing,
  setTimer,
  clearTimer,
}: HandoverPort): TicketHandover {
  let last: Promise<void> = Promise.resolve()

  return {
    handOver(meetingId) {
      if (!post) return () => {}
      let stopped = false
      let timer: unknown = null
      /** 받는 중이거나 다시 받기를 기다린다. 그 사이의 「없다」는 이미 하고 있는 일이다 */
      let busy = false

      async function attempt() {
        if (stopped) return
        try {
          const ticket = await ask(meetingId)
          if (ticket) post?.({ type: "reportTicket.keep", meetingId, ticket })
          busy = false
        } catch {
          if (!stopped) timer = setTimer(enqueue, RETRY_MS)
        }
      }
      function enqueue() {
        busy = true
        last = last.then(attempt)
      }
      enqueue()
      const stopListening = onMissing(() => {
        if (!busy) enqueue()
      })

      return () => {
        stopped = true
        stopListening()
        if (timer !== null) clearTimer(timer)
      }
    },
    drop(meetingId) {
      if (!post) return
      // 한 번 실패해도 뒤의 것은 한다.
      last = last
        .then(() => post({ type: "reportTicket.drop", meetingId }))
        .catch(() => {})
    },
  }
}
