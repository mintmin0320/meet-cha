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

export type LiveTrip = {
  departedAt: string
  /** 끝나기 전에는 null. 끝난 때와 끝난 이유는 같이 채워진다. */
  endedAt: string | null
  endReason: LiveTripEnd | null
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

/** 가는 사람의 가는 중 화면. */
export function liveTripPath(meetingId: string): string {
  return `/m/${meetingId}/on-the-way`
}
