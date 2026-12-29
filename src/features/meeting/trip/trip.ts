import type { Coordinates } from "@/shared/location/coordinates"

import type { Gacha, GachaDraw } from "../gacha/gacha"
import {
  elapsedMinutes,
  liveTripPhase,
  remainingMeters,
  staleMinutes,
  visibleLocation,
  type LiveTripPhase,
} from "../liveTrip/liveTrip"
import type { Meeting } from "../meeting"

/**
 * 여정(trip) — **가는 사람이 처음부터 정해진** 약속의 진행.
 *
 * 한 사람이 만날 곳까지 가는 경로를 고르고, 뽑기에 조건을 걸고, 한마디를 붙여 링크를 보낸다.
 * 받은 사람은 뽑기만 한다. 제안을 주고받아 누가 더 멀리 가는지 가리는 흐름과 달리
 * 여기서는 가는 쪽이 곧 조건을 거는 쪽이다.
 */

/** 경로를 이루는 교통수단. */
export type Transport =
  "subway" | "cityBus" | "intercityBus" | "expressBus" | "train" | "air"

/** 경로 후보 하나. */
export type Route = {
  id: string
  transports: Transport[]
  durationMinutes: number
  fareWon: number
  transferCount: number
  /** 후보 가운데 가장 빨리 닿는 경로 */
  isBest: boolean
}

export type Trip = {
  /** 가는 사람. 이 사람이 뽑기에 조건을 건다. */
  travelerId: string
  /** 만날 곳을 담은 제안 */
  proposalId: string
  routes: Route[]
  selectedRouteId: string | null
  /** 링크를 받는 사람에게 남기는 한마디 */
  note: string | null
}

/** 여정의 걸음 가운데 폼이 서버에서 돌려받는 것. 성공하면 다음 화면으로 넘어가 돌려줄 말이 없다. */
export type TripStepResult = {
  error: string | null
}

export const NOTE_MAX_LENGTH = 50

export type NoteCheck =
  { ok: true; note: string } | { ok: false; reason: "empty" | "tooLong" }

export function checkNote(value: unknown): NoteCheck {
  if (typeof value !== "string") return { ok: false, reason: "empty" }

  const note = value.trim()
  if (note.length === 0) return { ok: false, reason: "empty" }
  if (note.length > NOTE_MAX_LENGTH) return { ok: false, reason: "tooLong" }

  return { ok: true, note }
}

export function selectedRoute(trip: Trip): Route | null {
  return trip.routes.find((route) => route.id === trip.selectedRouteId) ?? null
}

/** 후보 가운데 가장 빠른 경로에 표시를 붙인다. 같은 시간이면 앞선 것 하나만. */
export function markBestRoute(routes: Omit<Route, "isBest">[]): Route[] {
  const fastest = Math.min(...routes.map((route) => route.durationMinutes))
  const bestIndex = routes.findIndex(
    (route) => route.durationMinutes === fastest,
  )
  return routes.map((route, index) => ({
    ...route,
    isBest: index === bestIndex,
  }))
}

/** 가는 사람이 지금 해야 할 걸음. 화면 이동과 서버 액션이 같은 판정을 쓴다. */
export type TripStep = "chooseRoute" | "setPrize" | "writeNote" | "share"

export function tripStep(trip: Trip, gacha: Gacha | null): TripStep {
  if (!selectedRoute(trip)) return "chooseRoute"
  if (!gacha) return "setPrize"
  if (!trip.note) return "writeNote"
  return "share"
}

const stepSegment: Record<TripStep, string> = {
  chooseRoute: "route-choice",
  setPrize: "gacha-create",
  writeNote: "message-choice",
  share: "share",
}

export function tripStepPath(meetingId: string, step: TripStep): string {
  return `/m/${meetingId}/${stepSegment[step]}`
}

/**
 * 링크를 받은 사람의 화면에 실리는 것 **전부**다. 여기 없는 값은 받는 사람의 브라우저로 가지 않는다 —
 * 가는 사람의 출발 지점과 그 좌표, 당일에 출발한 자리, 고르지 않은 경로 후보가 그렇다.
 */
export type TripDrawView = {
  /** 가는 사람이 링크를 보낼 준비를 마쳤는가 */
  ready: boolean
  durationMinutes: number
  fareWon: number
  /** 걸린 조건. 준비를 마치기 전에는 null */
  prize: string | null
  /** 가는 사람이 남긴 한마디. 준비를 마치기 전에는 null */
  note: string | null
  /** 이미 뽑았으면 그 결과 */
  draw: Pick<GachaDraw, "capsule" | "prize"> | null
  /** 가는 사람이 출발했는지, 끝났는지. 출발한 때와 끝난 때는 싣지 않는다. */
  live: LiveTripPhase
  /** 가는 사람이 만날 곳까지 남긴 직선 거리(m). 가는 중이고 위치가 한 번이라도 왔을 때만 있다. */
  remainingMeters: number | null
  /** 만날 곳의 좌표 — 지도에 올린다. 가는 중일 때만 싣는다 */
  spot: Coordinates | null
  /**
   * 가는 사람의 지금 좌표 — 지도의 점. **출발한 자리에서 300m 를 벗어나 있을 때만 싣는다**(`visibleLocation`).
   * 그 안에서는 거리만 나간다. 출발한 자리는 어느 때도 싣지 않는다.
   */
  travelerAt: Coordinates | null
  /** 가는 사람의 위치가 1분 넘게 안 왔으면, 마지막으로 확인된 지 몇 분인지 */
  staleMinutes: number | null
  /** 출발해서 도착하기까지 걸린 시간(분). 도착했을 때만 있다. 출발한 때와 도착한 때는 싣지 않는다 */
  elapsedMinutes: number | null
}

export function tripDrawView(meeting: Meeting, now: Date): TripDrawView | null {
  const trip = meeting.trip
  const spot = meeting.proposals.find(
    (proposal) => proposal.id === trip?.proposalId,
  )
  if (!trip || !spot) return null

  const route = selectedRoute(trip)
  const ready = tripStep(trip, spot.gacha) === "share"
  const draw = spot.gacha?.draw
  const live = liveTripPhase(meeting.liveTrip)

  return {
    ready,
    durationMinutes: route?.durationMinutes ?? 0,
    fareWon: route?.fareWon ?? 0,
    prize: ready ? (spot.gacha?.prize ?? null) : null,
    note: ready ? trip.note : null,
    draw: draw ? { capsule: draw.capsule, prize: draw.prize } : null,
    live,
    remainingMeters: remainingMeters(meeting.liveTrip, spot.place),
    spot: live === "onTheWay" ? (spot.place.coordinates ?? null) : null,
    travelerAt: visibleLocation(meeting.liveTrip),
    staleMinutes: staleMinutes(meeting.liveTrip, now),
    elapsedMinutes: elapsedMinutes(meeting.liveTrip),
  }
}

/**
 * 자리가 없는 사람이 자리가 다 찬 약속을 열었을 때 보는 것 **전부**다 — 나온 캡슐과 그 내용.
 * 한마디, 걸리는 시간과 요금, 누가 뽑았는지는 자리를 가진 사람만 본다. 아직 안 뽑혔으면 null.
 */
export type TripResultView = Pick<GachaDraw, "capsule" | "prize">

export function tripResultView(meeting: Meeting): TripResultView | null {
  const trip = meeting.trip
  const spot = meeting.proposals.find(
    (proposal) => proposal.id === trip?.proposalId,
  )
  const draw = trip ? spot?.gacha?.draw : null

  return draw ? { capsule: draw.capsule, prize: draw.prize } : null
}
