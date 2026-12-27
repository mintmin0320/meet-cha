import {
  distanceMeters,
  readCoordinates,
  type Coordinates,
} from "@/shared/location/coordinates"

import type { Place } from "../meeting"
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
   * 출발한 자리 — 출발을 누른 뒤 처음 올라온 위치. 집일 수 있다.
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

/**
 * 올라온 위치를 받은 뒤의 진행. 받지 않으면 **받은 것 그대로**를 돌려준다:
 *   · 가는 중이 아닌 약속에 온 위치는 버린다
 *   · 지금 가진 것보다 나중에 잰 것만 받는다 — 늦게 도착한 옛 위치나 두 번 온 같은 위치는 아무것도 바꾸지 않는다
 *
 * 저장소(`recordLocation`)가 같은 규칙을 한 번의 쓰기로 지킨다. 규칙을 고치면 둘을 같이 고친다.
 */
export function applyLocation(
  liveTrip: LiveTrip,
  report: LocationReport,
  receivedAt: string,
): LiveTrip {
  if (liveTripPhase(liveTrip) !== "onTheWay") return liveTrip
  if (liveTrip.location && report.measuredAt <= liveTrip.location.measuredAt)
    return liveTrip

  return {
    ...liveTrip,
    location: {
      coordinates: report.coordinates,
      accuracyMeters: report.accuracyMeters,
      measuredAt: report.measuredAt,
      receivedAt,
    },
    // 출발한 자리는 처음 올라온 위치로 한 번만 정해진다.
    origin: liveTrip.origin ?? report.coordinates,
  }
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

/** 거리를 화면에 적는 모양. 1km 안쪽은 10m 단위, 그 밖은 0.1km 단위. */
export function formatDistance(meters: number): string {
  const rounded = Math.round(meters / 10) * 10
  return rounded < 1000 ? `${rounded}m` : `${(meters / 1000).toFixed(1)}km`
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

/** 가는 사람의 가는 중 화면. */
export function liveTripPath(meetingId: string): string {
  return `/m/${meetingId}/on-the-way`
}
