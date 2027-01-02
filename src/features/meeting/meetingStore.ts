import "server-only"

import { randomBytes } from "node:crypto"

import { supabaseServer } from "@/shared/lib/supabaseServer"

import type { Gacha, GachaDraw } from "./gacha/gacha"
import {
  expireIfOverdue,
  marksOrigin,
  type LiveTrip,
  type LiveTripEnd,
  type LocationReport,
} from "./liveTrip/liveTrip"
import {
  MEETING_CAPACITY,
  type Meeting,
  type Participant,
  type Proposal,
  type ProposalKind,
  type Place,
  type SeatClaim,
} from "./meeting"
import {
  GACHA_COLUMNS,
  LIVE_TRIP_COLUMNS,
  MEETING_COLUMNS,
  PARTICIPANT_COLUMNS,
  PROPOSAL_COLUMNS,
  TRIP_COLUMNS,
  toGacha,
  toGachaDraw,
  toLiveTrip,
  toMeeting,
  toParticipant,
  toProposal,
  toTrip,
  type GachaRow,
  type LiveTripRow,
  type MeetingRow,
  type ParticipantRow,
  type ProposalRow,
  type TripRow,
} from "./meetingRows"
import { createSecretToken, hashToken } from "./secretToken"
import type { Trip } from "./trip/trip"

/**
 * 약속 저장소 — Supabase(Postgres).
 *
 * 서버에서만 부른다. 호출부는 이 모듈의 async 인터페이스만 보고, 테이블 모양은 모른다.
 * 테이블 정의는 `supabase/migrations/` 에 있다.
 *
 * **쪼개지면 안 되는 규칙은 DB 제약에 맡긴다** — 「확인하고 나서 쓰는」 두 걸음으로 나누면
 * 동시에 들어온 요청 둘이 같이 통과한다. 그래서 일단 쓰고, 제약에 걸렸는지로 판정한다.
 */

/** Postgres 오류 코드. */
const UNIQUE_VIOLATION = "23505"
const FOREIGN_KEY_VIOLATION = "23503"
/** 번호 모양이 아닌 값을 번호 칸에 댔다. 주소로 들어온 엉뚱한 값이 여기 걸린다 — 없는 것으로 친다. */
const INVALID_TEXT_REPRESENTATION = "22P02"

type StoreError = { code?: string; message: string }

/** 예상한 갈래가 아닌 오류는 삼키지 않는다. 조용히 null 을 돌려주면 「없다」와 「고장 났다」가 섞인다. */
/** 끝난 약속에 남기지 않는 것 — 마지막 위치와 그 시각들, 출발한 자리. */
const NO_LOCATION = {
  location: null,
  located_at: null,
  location_received_at: null,
  origin: null,
}

function fail(doing: string, error: StoreError): never {
  throw new Error(
    `약속 저장소: ${doing} 실패 (${error.code ?? "?"}) ${error.message}`,
  )
}

/** 주소창에 그대로 노출되는 값이라 짧고 읽기 쉬운 문자만 쓴다. */
function createMeetingId(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789"
  return Array.from(
    randomBytes(10),
    (byte) => alphabet[byte % alphabet.length],
  ).join("")
}

/** 저장소에 넘기는 제안. id·시각은 저장소가 매긴다. */
type NewProposal = {
  participantId: string
  kind: ProposalKind
  place: Place
}

/** 그 제안이 그 약속의 것인지. 남의 약속 번호에 제안 번호를 끼워 넣는 걸 막는다. */
async function proposalBelongs(
  meetingId: string,
  proposalId: string,
): Promise<boolean> {
  const { data, error } = await supabaseServer()
    .from("proposals")
    .select("id")
    .eq("id", proposalId)
    .eq("meeting_id", meetingId)
    .maybeSingle()
  if (error) {
    if (error.code === INVALID_TEXT_REPRESENTATION) return false
    fail("제안 확인", error)
  }
  return data !== null
}

export const meetingStore = {
  async create(): Promise<Meeting> {
    const { data, error } = await supabaseServer()
      .from("meetings")
      .insert({ id: createMeetingId() })
      .select("id, created_at")
      .single<{ id: string; created_at: string }>()
    if (error) fail("약속 만들기", error)

    return {
      id: data.id,
      participants: [],
      proposals: [],
      trip: null,
      liveTrip: null,
      createdAt: data.created_at,
    }
  },

  async find(meetingId: string): Promise<Meeting | null> {
    const { data, error } = await supabaseServer()
      .from("meetings")
      .select(MEETING_COLUMNS)
      .eq("id", meetingId)
      .maybeSingle<MeetingRow>()
    if (error) fail("약속 읽기", error)
    if (!data) return null

    // 시간이 지난 가는 중 약속은 읽는 이 자리에서 끝낸다 — 따로 도는 작업이 없다.
    // 약속을 읽는 길이 모두 여기를 지나므로, 어디서 읽어도 끝난 것으로 나오고 위치가 지워진다.
    const meeting = toMeeting(data)
    const liveTrip = expireIfOverdue(meeting.liveTrip, new Date())
    if (!liveTrip?.endedAt || liveTrip === meeting.liveTrip) return meeting

    // 그 사이 다른 데서 먼저 끝났으면(도착, 직접 끄기) 아무것도 못 고친다. 먼저 끝난 이유를 읽어 온다.
    const closed =
      (await meetingStore.endLiveTrip(
        meetingId,
        "expired",
        liveTrip.endedAt,
      )) ?? (await meetingStore.findLiveTrip(meetingId))
    return { ...meeting, liveTrip: closed ?? liveTrip }
  },

  async findLiveTrip(meetingId: string): Promise<LiveTrip | null> {
    const { data, error } = await supabaseServer()
      .from("live_trips")
      .select(LIVE_TRIP_COLUMNS)
      .eq("meeting_id", meetingId)
      .maybeSingle<LiveTripRow>()
    if (error) fail("약속 당일의 진행 읽기", error)

    return data && toLiveTrip(data)
  },

  /**
   * 빈 자리 하나를 차지한다. **정원 검사와 자리 추가가 갈라지면 안 되는 자리**다.
   * 앞 자리부터 넣어 보고, 「그 자리는 이미 있다」는 제약에 걸리면 다음 자리로 간다.
   * 동시에 여럿이 들어와도 한 자리에 한 사람만 앉는다.
   *
   * 자리 토큰의 원문은 여기서 한 번만 돌려준다. 부르는 쪽이 쿠키에 심는다.
   */
  async claimSeat(meetingId: string): Promise<SeatClaim> {
    const token = createSecretToken()

    for (let seat = 0; seat < MEETING_CAPACITY; seat += 1) {
      const { data, error } = await supabaseServer()
        .from("participants")
        .insert({ meeting_id: meetingId, seat, token_hash: hashToken(token) })
        .select(PARTICIPANT_COLUMNS)
        .single<ParticipantRow>()

      if (!error) {
        return { status: "claimed", participant: toParticipant(data), token }
      }
      if (error.code === FOREIGN_KEY_VIOLATION) return { status: "notFound" }
      if (error.code !== UNIQUE_VIOLATION) fail("자리 배정", error)
    }

    return { status: "full" }
  },

  /** 참가자의 출발 지점을 정하거나 바꾼다. 누구 것인지는 부르는 쪽이 신원을 확인해 넘긴다. */
  async setDeparture(
    meetingId: string,
    participantId: string,
    departure: Place,
  ): Promise<Participant | null> {
    const { data, error } = await supabaseServer()
      .from("participants")
      .update({ departure })
      .eq("id", participantId)
      .eq("meeting_id", meetingId)
      .select(PARTICIPANT_COLUMNS)
      .maybeSingle<ParticipantRow>()
    if (error) {
      if (error.code === INVALID_TEXT_REPRESENTATION) return null
      fail("출발 지점 저장", error)
    }

    return data && toParticipant(data)
  },

  /**
   * 제안을 이력 끝에 붙인다. 자리와 달리 **정원이 없어** 경합이 없다 —
   * 낼 자격이 있는지는 부르는 쪽(서버 액션)이 신원을 확인해 판정한다.
   */
  async addProposal(
    meetingId: string,
    input: NewProposal,
  ): Promise<Proposal | null> {
    const { data, error } = await supabaseServer()
      .from("proposals")
      .insert({
        meeting_id: meetingId,
        participant_id: input.participantId,
        kind: input.kind,
        place: input.place,
      })
      .select(PROPOSAL_COLUMNS)
      .single<ProposalRow>()
    if (error) {
      if (
        error.code === FOREIGN_KEY_VIOLATION ||
        error.code === INVALID_TEXT_REPRESENTATION
      )
        return null
      fail("제안 저장", error)
    }

    return toProposal(data)
  },

  /**
   * 제안에 조건을 건다. **이미 걸려 있으면 덮어쓰지 않고 null** — 제안 하나에 뽑기는 하나뿐이라는
   * 제약이 막는다. 두 번 눌러도 처음 건 조건이 남는다.
   */
  async setPrize(
    meetingId: string,
    proposalId: string,
    input: { prizeById: string; prize: string },
  ): Promise<Gacha | null> {
    if (!(await proposalBelongs(meetingId, proposalId))) return null

    const { data, error } = await supabaseServer()
      .from("gachas")
      .insert({
        proposal_id: proposalId,
        prize_by_id: input.prizeById,
        prize: input.prize,
      })
      .select(GACHA_COLUMNS)
      .single<GachaRow>()
    if (error) {
      if (error.code === UNIQUE_VIOLATION) return null
      fail("조건 걸기", error)
    }

    return toGacha(data)
  },

  /**
   * 뽑은 결과를 박는다. **한 번 뽑히면 다시 뽑히지 않는다** — 「아직 안 뽑힌」 행만 고치고,
   * 이미 결과가 있으면 그걸 돌려준다. 다시 뽑아 마음에 드는 걸 고를 수 있으면 뽑기가 아니다.
   */
  async recordDraw(
    meetingId: string,
    proposalId: string,
    draw: GachaDraw,
  ): Promise<GachaDraw | null> {
    if (!(await proposalBelongs(meetingId, proposalId))) return null

    const written = await supabaseServer()
      .from("gachas")
      .update({
        drawn_capsule: draw.capsule,
        drawn_prize: draw.prize,
        drawn_by_id: draw.drawnById,
        drawn_at: draw.drawnAt,
      })
      .eq("proposal_id", proposalId)
      .is("drawn_at", null)
      .select(GACHA_COLUMNS)
      .maybeSingle<GachaRow>()
    if (written.error) fail("뽑기 결과 저장", written.error)
    if (written.data) return toGachaDraw(written.data)

    // 고친 행이 없다 — 조건이 안 걸렸거나, 누가 먼저 뽑았다.
    const existing = await supabaseServer()
      .from("gachas")
      .select(GACHA_COLUMNS)
      .eq("proposal_id", proposalId)
      .maybeSingle<GachaRow>()
    if (existing.error) fail("뽑기 결과 읽기", existing.error)

    return existing.data && toGachaDraw(existing.data)
  },

  /** 약속에 여정을 붙인다. 이미 있으면 덮어쓰지 않고 null. */
  async setTrip(meetingId: string, trip: Trip): Promise<Trip | null> {
    const { data, error } = await supabaseServer()
      .from("trips")
      .insert({
        meeting_id: meetingId,
        traveler_id: trip.travelerId,
        proposal_id: trip.proposalId,
        routes: trip.routes,
        selected_route_id: trip.selectedRouteId,
        note: trip.note,
      })
      .select(TRIP_COLUMNS)
      .single<TripRow>()
    if (error) {
      if (
        error.code === UNIQUE_VIOLATION ||
        error.code === FOREIGN_KEY_VIOLATION
      )
        return null
      fail("여정 저장", error)
    }

    return toTrip(data)
  },

  /** 후보 가운데 하나를 고른다. 후보에 없는 경로면 null — 「후보에 그 번호가 있는 행만」 고친다. */
  async selectRoute(meetingId: string, routeId: string): Promise<Trip | null> {
    const { data, error } = await supabaseServer()
      .from("trips")
      .update({ selected_route_id: routeId })
      .eq("meeting_id", meetingId)
      .contains("routes", JSON.stringify([{ id: routeId }]))
      .select(TRIP_COLUMNS)
      .maybeSingle<TripRow>()
    if (error) fail("경로 고르기", error)

    return data && toTrip(data)
  },

  async setNote(meetingId: string, note: string): Promise<Trip | null> {
    const { data, error } = await supabaseServer()
      .from("trips")
      .update({ note })
      .eq("meeting_id", meetingId)
      .select(TRIP_COLUMNS)
      .maybeSingle<TripRow>()
    if (error) fail("한마디 저장", error)

    return data && toTrip(data)
  },

  /**
   * 만날 곳의 좌표를 채운다. 좌표를 저장하기 전에 만든 약속이 출발할 때 쓴다.
   * 장소의 이름과 주소는 건드리지 않는다.
   */
  async setProposalPlace(
    meetingId: string,
    proposalId: string,
    place: Place,
  ): Promise<Proposal | null> {
    const { data, error } = await supabaseServer()
      .from("proposals")
      .update({ place })
      .eq("id", proposalId)
      .eq("meeting_id", meetingId)
      .select(PROPOSAL_COLUMNS)
      .maybeSingle<ProposalRow>()
    if (error) {
      if (error.code === INVALID_TEXT_REPRESENTATION) return null
      fail("만날 곳 좌표 저장", error)
    }

    return data && toProposal(data)
  },

  /**
   * 출발을 적는다. **한 약속에서 출발은 한 번뿐이다** — 이미 출발했으면 덮어쓰지 않고 있는 것을 돌려준다.
   * 두 번 눌러도 출발한 때가 바뀌지 않고, 끝난 약속이 되살아나지 않는다.
   */
  async depart(meetingId: string): Promise<LiveTrip | null> {
    const written = await supabaseServer()
      .from("live_trips")
      .insert({ meeting_id: meetingId })
      .select(LIVE_TRIP_COLUMNS)
      .single<LiveTripRow>()
    if (!written.error) return toLiveTrip(written.data)
    if (written.error.code === FOREIGN_KEY_VIOLATION) return null
    if (written.error.code !== UNIQUE_VIOLATION) fail("출발", written.error)

    return meetingStore.findLiveTrip(meetingId)
  },

  /**
   * 가는 중을 끝낸다. **「아직 안 끝난」 행만 고친다** — 이미 끝났거나 출발한 적이 없으면 null.
   * 먼저 끝난 이유가 남는다.
   *
   * 끝나면 마지막 위치와 출발한 자리를 **같은 쓰기에서** 지운다. 남는 것은 출발한 때와 끝난 때,
   * 어떻게 끝났는지뿐이다.
   */
  async endLiveTrip(
    meetingId: string,
    reason: LiveTripEnd,
    endedAt: string = new Date().toISOString(),
  ): Promise<LiveTrip | null> {
    const { data, error } = await supabaseServer()
      .from("live_trips")
      .update({ ended_at: endedAt, end_reason: reason, ...NO_LOCATION })
      .eq("meeting_id", meetingId)
      .is("ended_at", null)
      .select(LIVE_TRIP_COLUMNS)
      .maybeSingle<LiveTripRow>()
    if (error) fail("가는 중 끝내기", error)

    return data && toLiveTrip(data)
  },

  /**
   * 가는 사람의 위치를 적는다. **가장 최근 것 하나만 덮어쓴다.** 규칙은 `applyLocation` 과 같고,
   * 「확인하고 나서 쓰는」 두 걸음으로 나누지 않으려고 조건을 쓰기에 건다:
   *   · 아직 안 끝난 행만 고친다 — 가는 중이 아닌 약속에 온 위치는 버린다
   *   · 지금 가진 것보다 나중에 잰 것만 받는다 — 늦게 온 옛 위치, 두 번 온 같은 위치는 아무것도 바꾸지 않는다
   *   · 출발한 자리는 비어 있을 때만 채운다
   *
   * 그 위치가 만날 곳에 닿았으면(`reachesSpot` — 부르는 쪽이 판정해 넘긴다) 위치를 남기지 않고,
   * **같은 조건의 쓰기 한 번으로** 도착으로 끝내며 남아 있던 위치를 지운다.
   *
   * 받았으면 그 뒤의 진행을, 받지 않았으면 null 을 돌려준다.
   */
  async recordLocation(
    meetingId: string,
    report: LocationReport,
    { reachesSpot }: { reachesSpot: boolean },
  ): Promise<LiveTrip | null> {
    const receivedAt = new Date().toISOString()

    if (!reachesSpot && marksOrigin(report)) {
      const origin = await supabaseServer()
        .from("live_trips")
        .update({ origin: report.coordinates })
        .eq("meeting_id", meetingId)
        .is("ended_at", null)
        .is("origin", null)
      if (origin.error) fail("출발한 자리 저장", origin.error)
    }

    const { data, error } = await supabaseServer()
      .from("live_trips")
      .update(
        reachesSpot
          ? { ended_at: receivedAt, end_reason: "arrived", ...NO_LOCATION }
          : {
              location: {
                ...report.coordinates,
                accuracyMeters: report.accuracyMeters,
              },
              located_at: report.measuredAt,
              location_received_at: receivedAt,
            },
      )
      .eq("meeting_id", meetingId)
      .is("ended_at", null)
      .or(`located_at.is.null,located_at.lt."${report.measuredAt}"`)
      .select(LIVE_TRIP_COLUMNS)
      .maybeSingle<LiveTripRow>()
    if (error) fail("위치 저장", error)

    return data && toLiveTrip(data)
  },

  /**
   * 올리기 표를 새로 만든다. **「아직 안 끝난」 행만 고친다** — 출발하지 않았거나 끝났으면 null.
   * 먼저 준 표는 덮어써서 그때부터 쓸 수 없다. 원문은 여기서 한 번만 돌려준다.
   */
  async issueReportTicket(meetingId: string): Promise<string | null> {
    const ticket = createSecretToken()
    const { data, error } = await supabaseServer()
      .from("live_trips")
      .update({ report_ticket_hash: hashToken(ticket) })
      .eq("meeting_id", meetingId)
      .is("ended_at", null)
      .select("meeting_id")
      .maybeSingle<{ meeting_id: string }>()
    if (error) fail("올리기 표 만들기", error)

    return data && ticket
  },

  /** 그 약속에 저장된 올리기 표의 해시. 표를 준 적이 없으면 null. 약속을 읽을 때는 딸려 나오지 않는다. */
  async findReportTicketHash(meetingId: string): Promise<string | null> {
    const { data, error } = await supabaseServer()
      .from("live_trips")
      .select("report_ticket_hash")
      .eq("meeting_id", meetingId)
      .maybeSingle<{ report_ticket_hash: string | null }>()
    if (error) fail("올리기 표 확인", error)

    return data?.report_ticket_hash ?? null
  },

  async findParticipantByToken(
    meetingId: string,
    token: string,
  ): Promise<Participant | null> {
    const { data, error } = await supabaseServer()
      .from("participants")
      .select(PARTICIPANT_COLUMNS)
      .eq("meeting_id", meetingId)
      .eq("token_hash", hashToken(token))
      .maybeSingle<ParticipantRow>()
    if (error) fail("자리 확인", error)

    return data && toParticipant(data)
  },
}
