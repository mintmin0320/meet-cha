import { describe, expect, it } from "vitest"

import type { LocationFix } from "@/shared/location/locationStore"

import type { LocationReport } from "./liveTrip"
import { createLocationReporter } from "./locationReporter"

const cityHall: LocationFix = {
  coordinates: { longitude: 126.978, latitude: 37.566 },
  accuracyMeters: 12,
}
const oneStep: LocationFix = {
  coordinates: { longitude: 126.979, latitude: 37.566 },
  accuracyMeters: 12,
}
const twoSteps: LocationFix = {
  coordinates: { longitude: 126.98, latitude: 37.566 },
  accuracyMeters: 12,
}

/** 손으로 돌리는 시계. 시간이 가면 걸어 둔 일이 돈다. */
function setup() {
  let now = 1_000_000
  let timer: { at: number; run: () => void } | null = null
  const sent: { at: number; longitude: number; measuredAt: string }[] = []
  const reports: LocationReport[] = []

  const reporter = createLocationReporter({
    send(report) {
      reports.push(report)
      sent.push({
        at: now,
        longitude: report.coordinates.longitude,
        measuredAt: report.measuredAt,
      })
    },
    now: () => now,
    setTimer(run, delayMs) {
      timer = { at: now + delayMs, run }
      return 1
    },
    clearTimer() {
      timer = null
    },
  })

  return {
    reporter,
    sent,
    /** 가장 최근에 내보낸 것이 서버에 닿지 못했다 */
    failLast() {
      reporter.failed(reports[reports.length - 1])
    },
    reports,
    pass(ms: number) {
      const until = now + ms
      if (timer && timer.at <= until) {
        const due = timer
        timer = null
        now = due.at
        due.run()
      }
      now = until
    },
    hasTimer: () => timer !== null,
  }
}

describe("위치를 올리는 간격", () => {
  it("처음 잡힌 위치는 바로 올린다", () => {
    const { reporter, sent } = setup()

    reporter.report(cityHall)

    expect(sent).toHaveLength(1)
    expect(sent[0].longitude).toBe(126.978)
  })

  it("움직였을 때만 올린다 — 같은 자리는 다시 올리지 않는다", () => {
    const { reporter, sent, pass } = setup()

    reporter.report(cityHall)
    pass(10_000)
    reporter.report({ ...cityHall })
    reporter.report({ ...cityHall, accuracyMeters: 30 })

    expect(sent).toHaveLength(1)
  })

  it("같은 자리여도 흐릿하던 위치(오차 200m 초과)가 또렷해졌으면 올린다 — 만날 곳에 선 채로도 도착할 수 있다", () => {
    const { reporter, sent, pass } = setup()

    reporter.report({ ...cityHall, accuracyMeters: 500 })
    pass(6_000)
    reporter.report({ ...cityHall, accuracyMeters: 20 })

    expect(sent).toHaveLength(2)
  })

  it("5초에 한 번을 넘지 않는다 — 그 안에 움직이면 5초가 찼을 때 가장 최근 자리 하나만 올린다", () => {
    const { reporter, sent, pass } = setup()

    reporter.report(cityHall)
    pass(1_000)
    reporter.report(oneStep)
    pass(1_000)
    reporter.report(twoSteps)
    expect(sent).toHaveLength(1)

    pass(3_000)

    expect(sent).toHaveLength(2)
    expect(sent[1].longitude).toBe(126.98)
    expect(sent[1].at - sent[0].at).toBe(5_000)
  })

  it("5초가 지난 뒤에 움직이면 바로 올린다", () => {
    const { reporter, sent, pass } = setup()

    reporter.report(cityHall)
    pass(6_000)
    reporter.report(oneStep)

    expect(sent).toHaveLength(2)
  })

  it("올리는 위치에는 그 위치를 받은 때가 붙는다 — 올린 때가 아니다", () => {
    const { reporter, sent, pass } = setup()

    reporter.report(cityHall)
    pass(1_000)
    reporter.report(oneStep)
    pass(4_000)

    expect(sent[1].measuredAt).toBe(new Date(1_001_000).toISOString())
  })

  it("기다렸다 올린 자리로 다시 돌아와도 올리지 않는다", () => {
    const { reporter, sent, pass } = setup()

    reporter.report(cityHall)
    pass(1_000)
    reporter.report(oneStep)
    pass(1_000)
    reporter.report(cityHall)
    pass(10_000)

    expect(sent).toHaveLength(1)
  })

  it("그만두면 기다리던 것도 올리지 않는다", () => {
    const { reporter, sent, pass, hasTimer } = setup()

    reporter.report(cityHall)
    pass(1_000)
    reporter.report(oneStep)
    reporter.stop()
    pass(10_000)
    reporter.report(twoSteps)

    expect(hasTimer()).toBe(false)
    expect(sent).toHaveLength(1)
  })
})

describe("올리다 실패한 위치", () => {
  it("움직이지 않아도 5초가 차면 같은 위치를 다시 올린다 — 잰 때는 처음 그대로다", () => {
    const { reporter, sent, pass, failLast } = setup()

    reporter.report(cityHall)
    pass(1_000)
    failLast()
    expect(sent).toHaveLength(1)

    pass(4_000)

    expect(sent).toHaveLength(2)
    expect(sent[1].longitude).toBe(126.978)
    expect(sent[1].measuredAt).toBe(sent[0].measuredAt)
    expect(sent[1].at - sent[0].at).toBe(5_000)
  })

  it("닿을 때까지 5초마다 다시 올린다", () => {
    const { reporter, sent, pass, failLast } = setup()

    reporter.report(cityHall)
    failLast()
    pass(5_000)
    failLast()
    pass(5_000)

    expect(sent).toHaveLength(3)

    // 세 번째는 닿았다. 더 올리지 않는다
    pass(20_000)
    expect(sent).toHaveLength(3)
  })

  it("실패한 뒤 같은 자리가 다시 읽혀도 올린 것으로 치지 않는다", () => {
    const { reporter, sent, pass, failLast } = setup()

    reporter.report(cityHall)
    failLast()
    pass(1_000)
    reporter.report({ ...cityHall })
    pass(4_000)

    expect(sent).toHaveLength(2)
  })

  it("그 사이 움직였으면 실패한 것 대신 새 자리를 올린다", () => {
    const { reporter, sent, pass, failLast } = setup()

    reporter.report(cityHall)
    pass(1_000)
    reporter.report(oneStep)
    failLast()
    pass(4_000)

    expect(sent).toHaveLength(2)
    expect(sent[1].longitude).toBe(126.979)
  })

  it("더 새 위치를 이미 내보냈으면 늦게 온 실패는 아무것도 바꾸지 않는다", () => {
    const { reporter, sent, pass, reports } = setup()

    reporter.report(cityHall)
    pass(6_000)
    reporter.report(oneStep)
    reporter.failed(reports[0])
    pass(20_000)

    expect(sent).toHaveLength(2)
  })

  it("그만둔 뒤에는 실패해도 다시 올리지 않는다", () => {
    const { reporter, sent, pass, failLast, hasTimer } = setup()

    reporter.report(cityHall)
    reporter.stop()
    failLast()
    pass(20_000)

    expect(hasTimer()).toBe(false)
    expect(sent).toHaveLength(1)
  })
})
