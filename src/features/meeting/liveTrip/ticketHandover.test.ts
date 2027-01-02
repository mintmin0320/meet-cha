import type { WebMessage } from "@meet-cha/bridge"
import { describe, expect, it } from "vitest"

import { createTicketHandover } from "./ticketHandover"

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

/** 손으로 답하는 서버와, 받은 말을 적어 두는 앱. */
function setup({ inApp = true } = {}) {
  const posted: WebMessage[] = []
  const asks: {
    answer(ticket: string | null): void
    fail(): void
  }[] = []
  let retry: (() => void) | null = null
  const missing = new Set<() => void>()

  const handover = createTicketHandover({
    post: inApp ? (message) => posted.push(message) : null,
    ask: () =>
      new Promise((resolve, reject) => {
        asks.push({ answer: resolve, fail: () => reject(new Error("끊겼다")) })
      }),
    onMissing(listener) {
      missing.add(listener)
      return () => missing.delete(listener)
    },
    setTimer(run) {
      retry = run
      return 1
    },
    clearTimer() {
      retry = null
    },
  })
  return {
    handover,
    posted,
    asks,
    retry: () => retry,
    /** 앱이 표가 없다고 한다 */
    saysMissing() {
      for (const listener of [...missing]) listener()
    },
  }
}

const keep = (ticket: string): WebMessage => ({
  type: "reportTicket.keep",
  meetingId: "today",
  ticket,
})

describe("올리기 표를 앱에 넘긴다", () => {
  it("앱 안에서 가는 중이면 서버에서 표를 받아 앱에 넘긴다", async () => {
    const { handover, posted, asks } = setup()
    handover.handOver("today")
    await settle()
    asks[0].answer("one")
    await settle()
    expect(posted).toEqual([keep("one")])
  })

  it("브라우저에서는 표를 받지도 넘기지도 않는다", async () => {
    const { handover, posted, asks } = setup({ inApp: false })
    handover.handOver("today")
    handover.drop("today")
    await settle()
    expect(asks).toHaveLength(0)
    expect(posted).toEqual([])
  })

  it("받는 사이에 화면을 떠났어도 받은 표는 넘긴다 — 앱이 막힌 표를 들고 있지 않게", async () => {
    const { handover, posted, asks } = setup()
    const leave = handover.handOver("today")
    await settle()
    leave()
    asks[0].answer("one")
    await settle()
    expect(posted).toEqual([keep("one")])
  })

  it("떠났다 바로 돌아와도 먼저 것이 끝난 뒤에 새로 받는다 — 늘 마지막에 받은 표가 마지막에 넘어간다", async () => {
    const { handover, posted, asks } = setup()
    const leave = handover.handOver("today")
    await settle()
    leave()
    handover.handOver("today")
    await settle()
    expect(asks).toHaveLength(1)

    asks[0].answer("one")
    await settle()
    asks[1].answer("two")
    await settle()
    expect(posted).toEqual([keep("one"), keep("two")])
  })

  it("받는 사이에 끝났으면 넘긴 뒤에 지우라고 한다 — 끝난 표가 앱에 남지 않는다", async () => {
    const { handover, posted, asks } = setup()
    handover.handOver("today")
    await settle()
    handover.drop("today")
    asks[0].answer("one")
    await settle()
    expect(posted).toEqual([
      keep("one"),
      { type: "reportTicket.drop", meetingId: "today" },
    ])
  })

  it("잠깐 끊겨 못 받았으면 다시 받는다", async () => {
    const { handover, posted, asks, retry } = setup()
    handover.handOver("today")
    await settle()
    asks[0].fail()
    await settle()
    retry()?.()
    await settle()
    asks[1].answer("one")
    await settle()
    expect(posted).toEqual([keep("one")])
  })

  it("앱이 표가 없다고 하면 새로 받아 넘긴다 — 이미 받는 중이면 겹쳐 받지 않는다", async () => {
    const { handover, posted, asks, saysMissing } = setup()
    handover.handOver("today")
    await settle()
    saysMissing()
    asks[0].answer("one")
    await settle()
    expect(asks).toHaveLength(1)

    saysMissing()
    await settle()
    asks[1].answer("two")
    await settle()
    expect(posted).toEqual([keep("one"), keep("two")])
  })

  it("가는 중 화면을 떠났으면 앱이 표가 없다고 해도 받지 않는다", async () => {
    const { handover, asks, saysMissing } = setup()
    const leave = handover.handOver("today")
    await settle()
    asks[0].answer("one")
    await settle()
    leave()
    saysMissing()
    await settle()
    expect(asks).toHaveLength(1)
  })

  it("서버가 줄 수 없다고 하거나 화면을 떠났으면 다시 시도하지 않는다", async () => {
    const refused = setup()
    refused.handover.handOver("today")
    await settle()
    refused.asks[0].answer(null)
    await settle()
    expect(refused.retry()).toBeNull()
    expect(refused.posted).toEqual([])

    const left = setup()
    const leave = left.handover.handOver("today")
    await settle()
    leave()
    left.asks[0].fail()
    await settle()
    expect(left.retry()).toBeNull()
  })
})
