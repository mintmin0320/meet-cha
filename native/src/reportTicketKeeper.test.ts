import { describe, expect, it } from "vitest"

import { createReportTicketKeeper } from "./reportTicketKeeper"

function setup() {
  let saved: string | null = null
  let failing = false
  const keeper = createReportTicketKeeper({
    read: async () => saved,
    async write(value) {
      // 먼저 시작한 쓰기가 더 늦게 끝나는 기기를 흉내 낸다
      const slow = value.includes("slow") ? 10 : 0
      await new Promise((resolve) => setTimeout(resolve, slow))
      if (failing) throw new Error("저장소가 막혔다")
      saved = value
    },
    async remove() {
      saved = null
    },
  })
  return {
    keeper,
    keep: (meetingId: string, ticket: string) =>
      keeper.receive({ type: "reportTicket.keep", meetingId, ticket }),
    drop: (meetingId: string) =>
      keeper.receive({ type: "reportTicket.drop", meetingId }),
    kept: () => (saved ? JSON.parse(saved) : null),
    fail: (value: boolean) => {
      failing = value
    },
  }
}

describe("앱이 올리기 표를 가지고 있는다", () => {
  it("받은 표를 약속 번호와 함께 둔다", async () => {
    const { keep, kept } = setup()
    await keep("today", "one")
    expect(kept()).toEqual({ meetingId: "today", ticket: "one" })
  })

  it("새로 받으면 먼저 것은 버린다 — 먼저 쓰기가 더 늦게 끝나도 새 표가 남는다", async () => {
    const { keep, kept } = setup()
    // 둘 다 끝난 뒤에 본다. 늦게 끝난 옛 쓰기가 덮었으면 여기서 드러난다
    await Promise.all([keep("today", "slow"), keep("today", "two")])
    expect(kept()).toEqual({ meetingId: "today", ticket: "two" })
  })

  it("그 약속이 끝나면 지운다", async () => {
    const { keep, drop, kept } = setup()
    await Promise.all([keep("today", "slow"), drop("today")])
    expect(kept()).toBeNull()
  })

  it("끝난 다른 약속을 열어 봐도 지금 약속의 표는 남는다", async () => {
    const { keep, drop, kept } = setup()
    await keep("today", "one")
    await drop("yesterday")
    expect(kept()).toEqual({ meetingId: "today", ticket: "one" })
  })

  it("막힌 표를 버리는 사이 새 표로 바뀌었으면 새 표는 남는다", async () => {
    const { keeper, keep, kept } = setup()
    await keep("today", "one")
    await Promise.all([
      keep("today", "two"),
      keeper.discard({ meetingId: "today", ticket: "one" }),
    ])
    expect(kept()).toEqual({ meetingId: "today", ticket: "two" })

    await keeper.discard({ meetingId: "today", ticket: "two" })
    expect(await keeper.current()).toBeNull()
  })

  it("저장에 한 번 실패해도 다음 표는 받는다", async () => {
    const { keep, kept, fail } = setup()
    fail(true)
    await keep("today", "one")
    fail(false)
    await keep("today", "two")
    expect(kept()).toEqual({ meetingId: "today", ticket: "two" })
  })
})
