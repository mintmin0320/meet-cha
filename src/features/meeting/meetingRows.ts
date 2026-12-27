import type { Gacha, GachaDraw } from "./gacha/gacha"
import { readCoordinates } from "@/shared/location/coordinates"

import type { LiveLocation, LiveTrip } from "./liveTrip/liveTrip"

import {
  roleForSeat,
  type Meeting,
  type Participant,
  type Place,
  type Proposal,
  type ProposalKind,
} from "./meeting"
import type { Route, Trip } from "./trip/trip"

/**
 * 저장된 행을 약속으로 읽는 규칙.
 *
 * 테이블의 모양(snake_case, 흩어진 뽑기 결과 칸)을 아는 곳은 여기와 저장소뿐이다.
 * 화면과 규칙은 `meeting.ts` 의 모양만 본다.
 */

/** 저장된 장소. 좌표는 나중에 생긴 칸이라 없을 수 있고, 있어도 읽어 보기 전에는 믿지 않는다. */
export type PlaceRow = {
  label: string
  roadAddress?: string
  coordinates?: unknown
}

export type ParticipantRow = {
  id: string
  seat: number
  departure: PlaceRow | null
  joined_at: string
}

export type GachaRow = {
  prize_by_id: string
  prize: string
  drawn_capsule: GachaDraw["capsule"] | null
  drawn_prize: string | null
  drawn_by_id: string | null
  drawn_at: string | null
}

export type ProposalRow = {
  id: string
  seq: number
  participant_id: string
  kind: ProposalKind
  place: PlaceRow
  created_at: string
  /** 하나뿐인 관계라 객체로 오지만, 조회 방식에 따라 배열로도 온다. */
  gachas?: GachaRow | GachaRow[] | null
}

export type TripRow = {
  traveler_id: string
  proposal_id: string
  routes: Route[]
  selected_route_id: string | null
  note: string | null
}

/** 약속 당일의 진행. 끝난 이유는 읽어 보기 전에는 믿지 않는다. */
export type LiveTripRow = {
  departed_at: string
  ended_at: string | null
  end_reason: string | null
  /** 위치 칸들은 나중에 생겼다. 없을 수 있고, 있어도 읽어 보기 전에는 믿지 않는다. */
  location?: unknown
  located_at?: string | null
  location_received_at?: string | null
  origin?: unknown
}

export type MeetingRow = {
  id: string
  created_at: string
  participants: ParticipantRow[]
  proposals: ProposalRow[]
  trips: TripRow | TripRow[] | null
  /** 출발한 적 없는 약속에는 없다. */
  live_trips?: LiveTripRow | LiveTripRow[] | null
}

/** 조회에 쓰는 칸 목록. **자리 토큰의 해시는 읽어 오지 않는다.** */
export const PARTICIPANT_COLUMNS = "id, seat, departure, joined_at"
export const GACHA_COLUMNS =
  "prize_by_id, prize, drawn_capsule, drawn_prize, drawn_by_id, drawn_at"
export const PROPOSAL_COLUMNS =
  "id, seq, participant_id, kind, place, created_at"
export const TRIP_COLUMNS =
  "traveler_id, proposal_id, routes, selected_route_id, note"
export const LIVE_TRIP_COLUMNS =
  "departed_at, ended_at, end_reason, location, located_at, location_received_at, origin"
export const MEETING_COLUMNS = `id, created_at, participants(${PARTICIPANT_COLUMNS}), proposals(${PROPOSAL_COLUMNS}, gachas(${GACHA_COLUMNS})), trips(${TRIP_COLUMNS}), live_trips(${LIVE_TRIP_COLUMNS})`

function single<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

export function toPlace(row: PlaceRow): Place {
  const { coordinates: saved, ...place } = row
  const coordinates = readCoordinates(saved)
  return coordinates ? { ...place, coordinates } : place
}

export function toParticipant(row: ParticipantRow): Participant {
  return {
    id: row.id,
    role: roleForSeat(row.seat),
    departure: row.departure && toPlace(row.departure),
    joinedAt: row.joined_at,
  }
}

export function toGachaDraw(row: GachaRow): GachaDraw | null {
  if (!row.drawn_at || !row.drawn_capsule || !row.drawn_by_id) return null
  if (row.drawn_prize === null) return null

  return {
    capsule: row.drawn_capsule,
    prize: row.drawn_prize,
    drawnById: row.drawn_by_id,
    drawnAt: row.drawn_at,
  }
}

export function toGacha(row: GachaRow): Gacha {
  return {
    prizeById: row.prize_by_id,
    prize: row.prize,
    draw: toGachaDraw(row),
  }
}

export function toProposal(row: ProposalRow): Proposal {
  const gacha = single(row.gachas)
  return {
    id: row.id,
    participantId: row.participant_id,
    kind: row.kind,
    place: toPlace(row.place),
    gacha: gacha && toGacha(gacha),
    createdAt: row.created_at,
  }
}

export function toTrip(row: TripRow): Trip {
  return {
    travelerId: row.traveler_id,
    proposalId: row.proposal_id,
    routes: row.routes,
    selectedRouteId: row.selected_route_id,
    note: row.note,
  }
}

/** 저장된 최근 위치. 좌표·오차·두 시각 가운데 하나라도 못 읽으면 위치가 없는 것으로 친다. */
function toLiveLocation(row: LiveTripRow): LiveLocation | null {
  const coordinates = readCoordinates(row.location)
  const saved = row.location
  const accuracyMeters =
    typeof saved === "object" && saved !== null && "accuracyMeters" in saved
      ? saved.accuracyMeters
      : null
  if (!coordinates || typeof accuracyMeters !== "number") return null
  if (!row.located_at || !row.location_received_at) return null

  // 저장소가 돌려주는 시각의 모양(+00:00)을 올라올 때의 모양(Z)으로 맞춘다. 같은 모양이라야 순서를 견준다.
  return {
    coordinates,
    accuracyMeters,
    measuredAt: new Date(row.located_at).toISOString(),
    receivedAt: new Date(row.location_received_at).toISOString(),
  }
}

export function toLiveTrip(row: LiveTripRow): LiveTrip {
  const tracked = {
    location: toLiveLocation(row),
    origin: readCoordinates(row.origin),
  }
  if (!row.ended_at)
    return {
      departedAt: row.departed_at,
      endedAt: null,
      endReason: null,
      ...tracked,
    }

  // 끝난 때가 있으면 끝난 것이다. 이유를 못 읽어도 가는 중으로 되살리지 않는다.
  const endReason =
    row.end_reason === "arrived" || row.end_reason === "expired"
      ? row.end_reason
      : "stopped"
  return {
    departedAt: row.departed_at,
    endedAt: row.ended_at,
    endReason,
    ...tracked,
  }
}

export function toMeeting(row: MeetingRow): Meeting {
  const trip = single(row.trips)
  const liveTrip = single(row.live_trips)
  return {
    id: row.id,
    // 자리 순서가 곧 역할이고, 제안은 쌓인 순서가 곧 이력이다. 조회가 순서를 보장하지 않아 여기서 세운다.
    participants: [...row.participants]
      .sort((a, b) => a.seat - b.seat)
      .map(toParticipant),
    proposals: [...row.proposals].sort((a, b) => a.seq - b.seq).map(toProposal),
    trip: trip && toTrip(trip),
    liveTrip: liveTrip && toLiveTrip(liveTrip),
    createdAt: row.created_at,
  }
}
