import { describe, expect, it } from "vitest"

import {
  createBackgroundReporter,
  RETRY_MS,
  STILL_INTERVAL_MS,
  type MeasuredLocation,
  type UploadAnswer,
} from "./backgroundReporter"
import type { KeptTicket } from "./reportTicketKeeper"

const at = (second: number): MeasuredLocation => ({
  coordinates: { longitude: 127 + second / 1000, latitude: 37.5 },
  accuracyMeters: 10,
  measuredAt: new Date(Date.UTC(2027, 0, 2, 5, 0, second)).toISOString(),
})
/** 같은 자리에서 잰 것 */
const still = (second: number, accuracyMeters = 10): MeasuredLocation => ({
  ...at(second),
  coordinates: at(0).coordinates,
  accuracyMeters,
})
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
const today: KeptTicket = { meetingId: "today", ticket: "one" }

function setup({ kept = today as KeptTicket | null, allowed = true } = {}) {
  let on = false
  let inFront = false
  let asked = 0
  let clock = 0
  let unreadable = false
  let failsToStart = false
  let changing = 0
  let overlapped = false
  let timer: (() => void) | null = null
  const uploads: {
    ticket: string
    measuredAt: string
    answer(value: UploadAnswer): void
    fail(): void
  }[] = []
  const reporter = createBackgroundReporter({
    tickets: {
      async current() {
        if (unreadable) throw new Error("잠겨 있다")
        return kept
      },
      async discard(dead) {
        if (kept?.ticket === dead.ticket) kept = null
      },
    },
    isAllowed: async () => allowed,
    isInFront: () => inFront,
    tracking: {
      async isOn() {
        changing += 1
        overlapped ||= changing > 1
        await settle()
        changing -= 1
        return on
      },
      async start() {
        if (failsToStart) throw new Error("못 켠다")
        on = true
      },
      async stop() {
        on = false
      },
    },
    upload: (used, location) =>
      new Promise((resolve, reject) => {
        uploads.push({
          ticket: used.ticket,
          measuredAt: location.measuredAt,
          answer: resolve,
          fail: () => reject(new Error("끊겼다")),
        })
      }),
    askForTicket() {
      asked += 1
    },
    now: () => clock,
    setTimer(run) {
      timer = run
      return 1
    },
    clearTimer() {
      timer = null
    },
  })
  return {
    reporter,
    uploads,
    isOn: () => on,
    asked: () => asked,
    timer: () => timer,
    /** 시간이 흐른다. 걸어 둔 것이 있으면 돈다 */
    async pass(ms: number) {
      clock += ms
      const run = timer
      timer = null
      run?.()
      await settle()
    },
    overlapped: () => overlapped,
    lock(next: boolean) {
      unreadable = next
    },
    breakStart(next: boolean) {
      failsToStart = next
    },
    give(next: KeptTicket | null) {
      kept = next
    },
    allow(next: boolean) {
      allowed = next
    },
    front(next: boolean) {
      inFront = next
    },
  }
}

describe("추적을 언제 켜나", () => {
  it("표가 있고 「항상 허용」일 때만 켠다", async () => {
    const both = setup()
    await both.reporter.match()
    expect(both.isOn()).toBe(true)

    const noTicket = setup({ kept: null })
    await noTicket.reporter.match()
    expect(noTicket.isOn()).toBe(false)

    const notAllowed = setup({ allowed: false })
    await notAllowed.reporter.match()
    expect(notAllowed.isOn()).toBe(false)
  })

  it("표를 지우거나 권한을 거두면 끈다 — 끝난 뒤에는 위치를 읽지 않는다", async () => {
    const { reporter, give, allow, isOn } = setup()
    await reporter.match()
    allow(false)
    await reporter.match()
    expect(isOn()).toBe(false)

    allow(true)
    await reporter.match()
    expect(isOn()).toBe(true)
    give(null)
    await reporter.match()
    expect(isOn()).toBe(false)
  })

  it("여러 번 맞춰도 켜고 끄기가 겹치지 않는다", async () => {
    const { reporter, overlapped } = setup()
    await Promise.all([reporter.match(), reporter.match()])
    expect(overlapped()).toBe(false)
  })

  it("한 번 켜지 못했어도 다음에 맞추면 켠다", async () => {
    const { reporter, breakStart, isOn } = setup()
    breakStart(true)
    await reporter.match()
    breakStart(false)
    await reporter.match()
    expect(isOn()).toBe(true)
  })

  it("표를 읽지 못했으면 켜진 추적을 그대로 둔다 — 못 읽은 것은 없는 것이 아니다", async () => {
    const { reporter, lock, isOn, asked } = setup()
    await reporter.match()
    lock(true)
    await reporter.cameToFront()
    expect(isOn()).toBe(true)
    expect(asked()).toBe(0)
  })
})

describe("화면이 꺼진 동안 올린다", () => {
  const times = (uploads: { measuredAt: string }[]) =>
    uploads.map((each) => each.measuredAt)

  it("읽은 위치를 표로 올린다", async () => {
    const { reporter, uploads } = setup()
    void reporter.located([at(1)])
    await settle()
    expect(uploads).toHaveLength(1)
    expect(uploads[0]).toMatchObject({
      ticket: "one",
      measuredAt: at(1).measuredAt,
    })
  })

  it("앱이 앞에 떠 있으면 올리지 않고, 뒤로 가면 마지막 위치를 한 번 올린다", async () => {
    const { reporter, uploads, front } = setup()
    front(true)
    await reporter.located([at(1), at(2)])
    expect(uploads).toHaveLength(0)

    front(false)
    void reporter.wentBack()
    await settle()
    expect(times(uploads)).toEqual([at(2).measuredAt])
  })

  it("올리는 사이에 여럿이 오면 가장 나중 것만, 간격을 두고 올린다", async () => {
    const { reporter, uploads, pass } = setup()
    void reporter.located([at(1)])
    await settle()
    void reporter.located([at(2), at(4)])
    void reporter.located([at(3)])
    await settle()
    expect(uploads).toHaveLength(1)
    uploads[0].answer("onTheWay")
    await settle()
    expect(uploads).toHaveLength(1)
    await pass(5_000)
    expect(times(uploads)).toEqual([at(1).measuredAt, at(4).measuredAt])
  })

  it("멈춰 있으면 올리지 않다가, 오래 지나면 새로 읽은 것이 없어도 한 번 올린다", async () => {
    const { reporter, uploads, pass } = setup()
    void reporter.located([still(1)])
    await settle()
    uploads[0].answer("onTheWay")
    await settle()
    await pass(10_000)
    void reporter.located([still(11)])
    await settle()
    expect(uploads).toHaveLength(1)

    await pass(STILL_INTERVAL_MS)
    expect(times(uploads)).toEqual([still(1).measuredAt, still(11).measuredAt])
  })

  it("같은 자리여도 흐릿하던 위치가 또렷해지면 올린다 — 그래야 도착한다", async () => {
    const { reporter, uploads, pass } = setup()
    void reporter.located([still(1, 500)])
    await settle()
    uploads[0].answer("onTheWay")
    await settle()
    await pass(10_000)
    void reporter.located([still(11, 10)])
    await settle()
    expect(uploads).toHaveLength(2)
  })

  it("끝났다는 답을 받으면 표를 버리고 추적을 끈다", async () => {
    const { reporter, uploads, isOn, asked } = setup()
    await reporter.match()
    void reporter.located([at(1)])
    await settle()
    uploads[0].answer("over")
    await settle()
    await settle()
    expect(isOn()).toBe(false)
    expect(asked()).toBe(0)

    await reporter.located([at(2)])
    expect(uploads).toHaveLength(1)
  })

  it("막힌 표면 버리고 새로 달라고 한다", async () => {
    const { reporter, uploads, isOn, asked } = setup()
    await reporter.match()
    void reporter.located([at(1)])
    await settle()
    uploads[0].answer("badTicket")
    await settle()
    await settle()
    expect(isOn()).toBe(false)
    expect(asked()).toBe(1)
  })

  it("옛 표가 막혔다는 답이 새 표를 받은 뒤에 와도, 새 표로 계속 올린다", async () => {
    const { reporter, uploads, give, isOn, asked } = setup()
    await reporter.match()
    void reporter.located([at(1)])
    await settle()
    give({ meetingId: "today", ticket: "two" })
    uploads[0].answer("badTicket")
    await settle()
    await settle()
    expect(isOn()).toBe(true)
    expect(asked()).toBe(0)

    void reporter.located([at(2)])
    await settle()
    expect(uploads[1].ticket).toBe("two")
  })

  it("서버에 닿지 못했으면 움직이지 않아도 다시 올린다 — 그때까지 온 가장 나중 것으로", async () => {
    const { reporter, uploads, pass } = setup()
    void reporter.located([still(1)])
    await settle()
    void reporter.located([still(2)])
    uploads[0].fail()
    await settle()
    // 기다리는 동안 새 위치가 와도 서버를 두드리지 않는다
    void reporter.located([still(3)])
    await settle()
    expect(uploads).toHaveLength(1)

    await pass(RETRY_MS)
    expect(times(uploads)).toEqual([still(1).measuredAt, still(3).measuredAt])
  })

  it("표를 잠깐 읽지 못했으면 나중에 다시 올린다", async () => {
    const { reporter, uploads, lock, pass } = setup()
    lock(true)
    await reporter.located([at(1)])
    lock(false)
    await pass(RETRY_MS)
    expect(uploads).toHaveLength(1)
  })

  it("다시 올리기를 기다리는 사이 끝났으면 올리지 않는다", async () => {
    const { reporter, uploads, give, timer } = setup()
    void reporter.located([at(1)])
    await settle()
    uploads[0].fail()
    await settle()
    give(null)
    await reporter.match()
    expect(timer()).toBeNull()
    expect(uploads).toHaveLength(1)
  })

  it("뒤에 있는 동안 「항상 허용」을 거두면 올리지 않고 추적을 끈다", async () => {
    const { reporter, uploads, allow, isOn } = setup()
    await reporter.match()
    allow(false)
    await reporter.located([at(1)])
    expect(uploads).toHaveLength(0)
    expect(isOn()).toBe(false)
  })
})

describe("앱이 앞으로 왔다", () => {
  it("설정에서 「항상 허용」을 거뒀으면 추적을 끈다", async () => {
    const { reporter, allow, isOn } = setup()
    await reporter.match()
    allow(false)
    await reporter.cameToFront()
    expect(isOn()).toBe(false)
  })

  it("표가 없으면 웹에 달라고 하고, 있으면 조용히 둔다", async () => {
    const without = setup({ kept: null })
    await without.reporter.cameToFront()
    expect(without.asked()).toBe(1)

    const having = setup()
    await having.reporter.cameToFront()
    expect(having.asked()).toBe(0)
  })
})
