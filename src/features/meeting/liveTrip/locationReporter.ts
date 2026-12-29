import type { LocationFix } from "@/shared/location/locationStore"

import { ROUGH_ACCURACY_METERS } from "../trip/currentPlace"

import type { LocationReport } from "./liveTrip"

/**
 * 가는 사람의 위치를 서버로 올리는 간격을 정한다.
 *   · 움직였을 때만 올린다 — 같은 자리는 다시 올리지 않는다
 *   · 다만 같은 자리여도 흐릿하던 위치가 또렷해졌으면 올린다 — 서버는 오차가 큰 값으로는
 *     도착 처리하지 않아서, 만날 곳에 서 있는 채로 또렷해진 것을 알아야 도착한다.
 *     그 밖의 오차 변화(조금 좋아지거나 나빠지는 것)는 올리지 않는다
 *   · 올리다 실패한 위치는 올린 것으로 치지 않는다 — 간격이 차면 다시 올린다.
 *     만날 곳에 선 채 그 한 번이 실패해도, 다시 움직이지 않고 도착할 수 있어야 한다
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
  /**
   * `send` 로 내보낸 위치가 서버에 닿지 못했다. 그 사이 더 새 위치를 내보냈으면 아무 일도 없다.
   * 서버가 받고도 버린 것(가는 중이 아니다, 더 나중 것이 있다)은 실패가 아니다 — 부르지 않는다.
   */
  failed(report: LocationReport): void
  /** 그만 올린다. 기다리던 것도 버린다. */
  stop(): void
}

export function createLocationReporter({
  send,
  now,
  setTimer,
  clearTimer,
}: ReporterPort): LocationReporter {
  /** 서버에 닿은 것으로 치는 마지막 자리. 같은 자리를 다시 올리지 않는 데 쓴다 */
  let lastSent: LocationFix | null = null
  /** 마지막으로 내보낸 때와 그때 내보낸 것. 닿았든 못 닿았든 간격은 여기서부터 잰다 */
  let lastSentAt: number | null = null
  let lastReport: LocationReport | null = null
  let waiting: LocationReport | null = null
  let timer: unknown = null
  let stopped = false

  function flush() {
    timer = null
    if (!waiting || stopped) return

    const report = waiting
    waiting = null
    lastSent = {
      coordinates: report.coordinates,
      accuracyMeters: report.accuracyMeters,
    }
    lastSentAt = now()
    lastReport = report
    send(report)
  }

  /** 기다리는 것이 있으면 간격이 찼을 때 올리도록 걸어 둔다. 이미 찼으면 바로 올린다. */
  function schedule() {
    if (timer !== null) return

    const wait = lastSentAt === null ? 0 : lastSentAt + MIN_INTERVAL_MS - now()
    if (wait <= 0) flush()
    else timer = setTimer(flush, wait)
  }

  return {
    report(fix) {
      if (stopped) return

      const sameAsSent =
        lastSent !== null &&
        lastSent.coordinates.longitude === fix.coordinates.longitude &&
        lastSent.coordinates.latitude === fix.coordinates.latitude
      const gotSharp =
        lastSent !== null &&
        lastSent.accuracyMeters > ROUGH_ACCURACY_METERS &&
        fix.accuracyMeters <= ROUGH_ACCURACY_METERS
      if (sameAsSent && !gotSharp) {
        // 제자리로 돌아왔다. 기다리던 것도 올릴 까닭이 없다.
        waiting = null
        return
      }

      waiting = {
        coordinates: fix.coordinates,
        accuracyMeters: fix.accuracyMeters,
        measuredAt: new Date(now()).toISOString(),
      }
      schedule()
    },
    failed(report) {
      if (stopped || report !== lastReport) return

      // 올린 적 없는 것으로 되돌린다. 그 사이 새 자리가 기다리고 있으면 그쪽이 올라간다.
      lastSent = null
      waiting ??= report
      schedule()
    },
    stop() {
      stopped = true
      waiting = null
      if (timer !== null) clearTimer(timer)
      timer = null
    },
  }
}
