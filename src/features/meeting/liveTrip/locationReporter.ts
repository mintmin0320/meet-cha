import type { LocationFix } from "@/shared/location/locationStore"

import type { LocationReport } from "./liveTrip"

/**
 * 가는 사람의 위치를 서버로 올리는 간격을 정한다.
 *   · 움직였을 때만 올린다 — 같은 자리는 다시 올리지 않는다
 *   · 5초에 한 번을 넘지 않는다 — 그 안에 움직이면 5초가 찼을 때 가장 최근 자리 하나만 올린다
 *
 * 시계와 타이머를 받아서 쓰는 건 브라우저 없이도 규칙을 시험하려는 것이다.
 */

const MIN_INTERVAL_MS = 5_000

type ReporterPort = {
  send(report: LocationReport): void
  now(): number
  setTimer(run: () => void, delayMs: number): unknown
  clearTimer(timer: unknown): void
}

export type LocationReporter = {
  /** 새로 읽은 위치를 넘긴다. 올릴지, 언제 올릴지는 여기서 정한다. */
  report(fix: LocationFix): void
  /** 그만 올린다. 기다리던 것도 버린다. */
  stop(): void
}

export function createLocationReporter({
  send,
  now,
  setTimer,
  clearTimer,
}: ReporterPort): LocationReporter {
  let lastSent: { coordinates: LocationFix["coordinates"]; at: number } | null =
    null
  let waiting: LocationReport | null = null
  let timer: unknown = null
  let stopped = false

  function flush() {
    timer = null
    if (!waiting || stopped) return

    const report = waiting
    waiting = null
    lastSent = { coordinates: report.coordinates, at: now() }
    send(report)
  }

  return {
    report(fix) {
      if (stopped) return

      const sameAsSent =
        lastSent !== null &&
        lastSent.coordinates.longitude === fix.coordinates.longitude &&
        lastSent.coordinates.latitude === fix.coordinates.latitude
      if (sameAsSent) {
        // 제자리로 돌아왔다. 기다리던 것도 올릴 까닭이 없다.
        waiting = null
        return
      }

      waiting = {
        coordinates: fix.coordinates,
        accuracyMeters: fix.accuracyMeters,
        measuredAt: new Date(now()).toISOString(),
      }
      if (timer !== null) return

      const wait = lastSent ? lastSent.at + MIN_INTERVAL_MS - now() : 0
      if (wait <= 0) flush()
      else timer = setTimer(flush, wait)
    },
    stop() {
      stopped = true
      waiting = null
      if (timer !== null) clearTimer(timer)
      timer = null
    },
  }
}
