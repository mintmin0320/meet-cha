import {
  distanceMeters,
  readCoordinates,
  type Coordinates,
} from "@/shared/location/coordinates"

import type { Place } from "../meeting"
import { ROUGH_ACCURACY_METERS } from "../trip/currentPlace"
import type { TripStep } from "../trip/trip"

/**
 * 약속 당일의 진행(liveTrip) — 가는 사람이 「지금 출발해요」를 누른 뒤부터 끝날 때까지.
 *
 * 1막의 여정(trip)이 「어떻게 갈지 정하고 조건을 거는」 진행이라면, 이것은 「실제로 가고 있는」 진행이다.
 * 출발을 누르기 전에는 아예 없다. 한 약속에 한 번뿐이다 — 도착하거나 끝난 뒤 다시 시작되지 않는다.
 */

/** 어떻게 끝났나: 만날 곳에 닿았다 / 직접 껐다 / 시간이 지났다. */
export type LiveTripEnd = "arrived" | "stopped" | "expired"

/** 가는 사람의 가장 최근 위치. 지나온 길은 남기지 않는다 — 하나만 덮어쓴다. */
export type LiveLocation = {
  coordinates: Coordinates
  accuracyMeters: number
  /** 기기가 잰 때. 늦게 도착한 옛 위치를 가려내는 데 쓴다. */
  measuredAt: string
  /** 서버가 받은 때. 한동안 안 왔는지는 이걸로 잰다 — 기기 시계에 기대지 않는다. */
  receivedAt: string
}

export type LiveTrip = {
  departedAt: string
  /** 끝나기 전에는 null. 끝난 때와 끝난 이유는 같이 채워진다. */
  endedAt: string | null
  endReason: LiveTripEnd | null
  /** 위치가 한 번도 안 올라왔으면 null */
  location: LiveLocation | null
  /**
   * 출발한 자리 — 출발을 누른 뒤 처음 올라온 또렷한 위치. 집일 수 있다.
   * **서버만 안다.** 받는 사람에게 나가지 않는다.
   */
  origin: Coordinates | null
}

/** 약속 당일의 상태 넷: 출발 전 / 가는 중 / 도착 / 끝남(직접 껐거나 시간이 지났다). */
export type LiveTripPhase = "before" | "onTheWay" | "arrived" | "ended"

export function liveTripPhase(liveTrip: LiveTrip | null): LiveTripPhase {
  if (!liveTrip) return "before"
  if (!liveTrip.endedAt) return "onTheWay"
  return liveTrip.endReason === "arrived" ? "arrived" : "ended"
}

export type DepartCheck =
  | { ok: true }
  | {
      ok: false
      reason: "notTraveler" | "notReady" | "alreadyDeparted" | "over"
    }

/**
 * 출발할 수 있는가. 화면과 서버 액션이 같은 판정을 쓴다.
 * **뽑혔는지는 묻지 않는다** — 출발은 뽑기와 무관하다. 링크를 보낼 준비만 끝나 있으면 된다.
 */
export function checkDepart({
  isTraveler,
  step,
  liveTrip,
}: {
  isTraveler: boolean
  step: TripStep
  liveTrip: LiveTrip | null
}): DepartCheck {
  if (!isTraveler) return { ok: false, reason: "notTraveler" }

  const phase = liveTripPhase(liveTrip)
  if (phase === "onTheWay") return { ok: false, reason: "alreadyDeparted" }
  if (phase !== "before") return { ok: false, reason: "over" }

  if (step !== "share") return { ok: false, reason: "notReady" }
  return { ok: true }
}

/**
 * 출발할 때 만날 곳의 좌표를 어떻게 얻나. 남은 거리와 도착 판정이 이 좌표로 계산된다.
 * 좌표를 저장하기 전에 만든 약속에는 없어서, 그때는 주소로 구해 채운다.
 */
export type SpotLookup =
  | { status: "ready" }
  | { status: "lookUp"; roadAddress: string }
  | { status: "unknown" }

export function spotLookup(spot: Place): SpotLookup {
  if (spot.coordinates) return { status: "ready" }
  if (spot.roadAddress)
    return { status: "lookUp", roadAddress: spot.roadAddress }
  return { status: "unknown" }
}

/** 가는 사람의 기기가 올려 보내는 위치 하나. */
export type LocationReport = {
  coordinates: Coordinates
  accuracyMeters: number
  /** 기기가 그 위치를 받은 때 (ISO, UTC) */
  measuredAt: string
}

/** 올라온 위치의 모양을 본다. 화면을 거치지 않고도 올 수 있어 서버가 다시 본다. */
export function readLocationReport(value: unknown): LocationReport | null {
  if (typeof value !== "object" || value === null) return null
  if (
    !("coordinates" in value) ||
    !("accuracyMeters" in value) ||
    !("measuredAt" in value)
  )
    return null

  const coordinates = readCoordinates(value.coordinates)
  const { accuracyMeters, measuredAt } = value
  if (!coordinates) return null
  if (typeof accuracyMeters !== "number") return null
  if (!Number.isFinite(accuracyMeters) || accuracyMeters < 0) return null
  if (typeof measuredAt !== "string") return null

  const measured = new Date(measuredAt)
  if (Number.isNaN(measured.getTime())) return null

  // 한 가지 모양으로 맞춘다. 같은 모양이면 글자 순서가 곧 시간 순서다.
  return { coordinates, accuracyMeters, measuredAt: measured.toISOString() }
}

/** 기기 시계가 서버보다 이만큼 앞선 것까지는 그대로 받는다. */
const CLOCK_AHEAD_MS = 60_000

/**
 * 앞선 시각으로 잰 위치를 서버 시각 가까이로 당긴다. 더 나중에 잰 것만 받으므로, 먼 앞날의 시각이
 * 한 번 들어오면 그 뒤의 진짜 위치와 도착까지 모두 버려진다. 시계가 빠른 폰도 있어 물리치지 않고 당긴다.
 */
export function capMeasuredAt(
  report: LocationReport,
  now: Date,
): LocationReport {
  const latest = new Date(now.getTime() + CLOCK_AHEAD_MS).toISOString()
  return report.measuredAt > latest ? { ...report, measuredAt: latest } : report
}

/** 만날 곳에서 이 안에 들어오면 도착이다. */
export const ARRIVAL_RADIUS_METERS = 100

/**
 * 이 위치가 만날 곳에 닿은 것인가.
 * **오차가 큰 값으로는 도착 처리하지 않는다** — 시작 화면이 「정확하지 않을 수 있다」고 알리는 것과 같은 선이다.
 * 한 번 도착하면 되돌릴 수 없어서(다시 출발하지 못한다) 흐릿한 값에 걸지 않는다.
 */
export function reachesSpot(report: LocationReport, spot: Place): boolean {
  if (!spot.coordinates) return false
  if (report.accuracyMeters > ROUGH_ACCURACY_METERS) return false

  return (
    distanceMeters(report.coordinates, spot.coordinates) <=
    ARRIVAL_RADIUS_METERS
  )
}

/**
 * 이 위치로 출발한 자리를 정해도 되는가. **흐릿한 값(오차 200m 초과)으로는 정하지 않는다** —
 * 실내에서 처음 잡힌 위치는 1km 씩 빗나가기도 한다. 그 자리를 출발한 자리로 굳히면
 * 가리는 원이 엉뚱한 곳에 생기고, 위치가 또렷해지는 순간 진짜 출발한 자리가 받는 사람에게 나간다.
 */
export function marksOrigin(report: LocationReport): boolean {
  return report.accuracyMeters <= ROUGH_ACCURACY_METERS
}

/** 끝난 뒤에 남는 것 — 출발한 때와 끝난 때, 어떻게 끝났는지뿐이다. 마지막 위치와 출발한 자리는 지운다. */
function ended(
  liveTrip: LiveTrip,
  endReason: LiveTripEnd,
  endedAt: string,
): LiveTrip {
  return {
    departedAt: liveTrip.departedAt,
    endedAt,
    endReason,
    location: null,
    origin: null,
  }
}

/**
 * 올라온 위치를 받은 뒤의 진행. 받지 않으면 **받은 것 그대로**를 돌려준다:
 *   · 가는 중이 아닌 약속에 온 위치는 버린다
 *   · 지금 가진 것보다 나중에 잰 것만 받는다 — 늦게 도착한 옛 위치나 두 번 온 같은 위치는 아무것도 바꾸지 않는다
 * 받은 위치가 만날 곳에 닿았으면 위치를 남기는 대신 도착으로 끝낸다.
 *
 * 저장소(`recordLocation`)가 같은 규칙을 한 번의 쓰기로 지킨다. 규칙을 고치면 둘을 같이 고친다.
 */
export function applyLocation(
  liveTrip: LiveTrip,
  report: LocationReport,
  receivedAt: string,
  spot: Place,
): LiveTrip {
  if (liveTripPhase(liveTrip) !== "onTheWay") return liveTrip
  if (liveTrip.location && report.measuredAt <= liveTrip.location.measuredAt)
    return liveTrip

  if (reachesSpot(report, spot)) return ended(liveTrip, "arrived", receivedAt)

  return {
    ...liveTrip,
    location: {
      coordinates: report.coordinates,
      accuracyMeters: report.accuracyMeters,
      measuredAt: report.measuredAt,
      receivedAt,
    },
    // 출발한 자리는 처음 올라온 또렷한 위치로 한 번만 정해진다.
    origin:
      liveTrip.origin ?? (marksOrigin(report) ? report.coordinates : null),
  }
}

/** 출발하고 이만큼 지나면 도착하지 못했어도 끝난다. */
const EXPIRES_AFTER_MS = 6 * 60 * 60 * 1000

/**
 * 시간이 지난 가는 중 약속은 끝난 것으로 읽는다. 지나지 않았거나 이미 끝났으면 **받은 것 그대로**다.
 * 따로 도는 작업이 없다 — 약속을 읽는 자리(`meetingStore.find`)가 이걸로 판정하고 그때 지운다.
 * 끝난 때는 읽은 때가 아니라 시간이 다 된 때다. 언제 읽어도 같은 답이 나온다.
 */
export function expireIfOverdue(
  liveTrip: LiveTrip | null,
  now: Date,
): LiveTrip | null {
  if (!liveTrip || liveTripPhase(liveTrip) !== "onTheWay") return liveTrip

  const deadline = new Date(liveTrip.departedAt).getTime() + EXPIRES_AFTER_MS
  if (now.getTime() < deadline) return liveTrip

  return ended(liveTrip, "expired", new Date(deadline).toISOString())
}

/** 출발해서 도착하기까지 걸린 시간(분). 도착하지 못하고 끝났으면 걸린 시간은 없다. */
export function elapsedMinutes(liveTrip: LiveTrip | null): number | null {
  if (!liveTrip?.endedAt || liveTripPhase(liveTrip) !== "arrived") return null

  const elapsedMs =
    new Date(liveTrip.endedAt).getTime() -
    new Date(liveTrip.departedAt).getTime()
  return Number.isFinite(elapsedMs)
    ? Math.max(0, Math.floor(elapsedMs / 60_000))
    : null
}

/** 걸린 시간을 화면에 적는 모양. */
export function formatElapsed(minutes: number): string {
  if (minutes < 1) return "1분 미만"
  if (minutes < 60) return `${minutes}분`

  const rest = minutes % 60
  const hours = `${Math.floor(minutes / 60)}시간`
  return rest === 0 ? hours : `${hours} ${rest}분`
}

/**
 * 만날 곳까지 남은 직선 거리(m). 경로 조회를 쓰지 않는다.
 * 가는 중이 아니거나, 위치가 아직 안 왔거나, 만날 곳의 좌표를 모르면 null.
 */
export function remainingMeters(
  liveTrip: LiveTrip | null,
  spot: Place,
): number | null {
  if (!liveTrip || liveTripPhase(liveTrip) !== "onTheWay") return null
  if (!liveTrip.location || !spot.coordinates) return null

  return distanceMeters(liveTrip.location.coordinates, spot.coordinates)
}

/** 가는 사람이 출발한 자리에서 이만큼 벗어나기 전에는 받는 사람에게 좌표를 주지 않는다. */
export const HIDDEN_RADIUS_METERS = 300

/**
 * 받는 사람에게 줄 가는 사람의 좌표. 줄 수 없으면 null — **화면에서 숨기는 것이 아니라 값을 내보내지 않는다.**
 *   · 출발한 자리(집일 수 있다)에서 300m 안에 있는 동안은 주지 않는다
 *   · 지금 위치만 본다 — 나갔다가 다시 300m 안으로 돌아와도 가린다
 *   · 출발한 자리를 모르면(또렷한 위치가 아직 한 번도 안 왔다) 가릴 곳을 알 수 없으니 주지 않는다
 *   · 지금 위치가 흐릿하면(오차 200m 초과) 주지 않는다 — 300m 를 벗어났는지 믿을 수 없다
 * 가리는 동안에도 남은 거리는 나간다(`remainingMeters`).
 */
export function visibleLocation(liveTrip: LiveTrip | null): Coordinates | null {
  if (!liveTrip || liveTripPhase(liveTrip) !== "onTheWay") return null
  if (!liveTrip.location || !liveTrip.origin) return null

  const { coordinates, accuracyMeters } = liveTrip.location
  if (accuracyMeters > ROUGH_ACCURACY_METERS) return null
  return distanceMeters(coordinates, liveTrip.origin) > HIDDEN_RADIUS_METERS
    ? coordinates
    : null
}

/** 거리를 화면에 적는 모양. 1km 안쪽은 10m 단위, 그 밖은 0.1km 단위. */
export function splitDistance(meters: number): {
  value: string
  unit: "m" | "km"
} {
  const rounded = Math.round(meters / 10) * 10
  return rounded < 1000
    ? { value: String(rounded), unit: "m" }
    : { value: (meters / 1000).toFixed(1), unit: "km" }
}

/** 이만큼 넘게 위치가 안 오면 「마지막으로 확인된 때」를 알린다. */
const STALE_AFTER_MS = 60_000

/**
 * 가는 사람의 위치가 한동안 안 왔으면, 마지막으로 확인된 지 몇 분인지. 끊긴 게 아니면 null.
 * 화면을 끄거나 다른 앱으로 가면 올리기가 멈춘다(웹의 한계) — 받는 사람은 이걸로 안다.
 */
export function staleMinutes(
  liveTrip: LiveTrip | null,
  now: Date,
): number | null {
  if (!liveTrip || liveTripPhase(liveTrip) !== "onTheWay") return null
  if (!liveTrip.location) return null

  const quietMs =
    now.getTime() - new Date(liveTrip.location.receivedAt).getTime()
  return quietMs > STALE_AFTER_MS ? Math.floor(quietMs / 60_000) : null
}

/** 가는 사람의 가는 중 화면. 도착한 뒤에는 같은 주소가 도착 화면이 된다. */
export function liveTripPath(meetingId: string): string {
  return `/m/${meetingId}/on-the-way`
}
