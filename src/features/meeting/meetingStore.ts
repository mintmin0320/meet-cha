import { randomBytes, randomUUID } from "node:crypto"

import {
  MEETING_CAPACITY,
  roleForSeat,
  type Meeting,
  type Participant,
  type Proposal,
  type ProposalKind,
  type Place,
  type SeatClaim,
} from "./meeting"

/**
 * 약속 저장소 — **1차 임시 구현(서버 메모리)**.
 *
 * Supabase 는 1차에 붙이지 않기로 했다(`.claude/loop/inventory.md` 「현재 단계」).
 * 그래서 여기만 갈아끼우면 되도록 호출부는 전부 async 인터페이스로만 이 모듈을 본다.
 *
 * 서버에서만 부를 것. 개발 서버를 재시작하면 내용이 사라진다.
 */

type MeetingTable = Map<string, Meeting>

// Next 개발 서버는 모듈을 다시 평가하므로, 전역에 고정해 두지 않으면 자리 배정이 리로드마다 초기화된다.
const globalForMeetings = globalThis as typeof globalThis & {
  meetingTable?: MeetingTable
}

const meetings: MeetingTable = (globalForMeetings.meetingTable ??= new Map())

/** 주소창에 그대로 노출되는 값이라 짧고 읽기 쉬운 문자만 쓴다. */
function createMeetingId(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789"
  return Array.from(randomBytes(10), (byte) => alphabet[byte % alphabet.length])
    .join("")
    .toString()
}

function cloneProposal(proposal: Proposal): Proposal {
  return { ...proposal, place: { ...proposal.place } }
}

function clone(meeting: Meeting): Meeting {
  return {
    ...meeting,
    participants: meeting.participants.map((participant) => ({ ...participant })),
    proposals: meeting.proposals.map(cloneProposal),
  }
}

/** 저장소에 넘기는 제안. id·시각은 저장소가 매긴다. */
type NewProposal = {
  participantId: string
  kind: ProposalKind
  place: Place
}

export const meetingStore = {
  async create(): Promise<Meeting> {
    const meeting: Meeting = {
      id: createMeetingId(),
      participants: [],
      proposals: [],
      createdAt: new Date().toISOString(),
    }
    meetings.set(meeting.id, meeting)
    return clone(meeting)
  },

  async find(meetingId: string): Promise<Meeting | null> {
    const meeting = meetings.get(meetingId)
    return meeting ? clone(meeting) : null
  },

  /**
   * 빈 자리 하나를 차지한다. **정원 검사와 자리 추가가 갈라지면 안 되는 자리**라
   * 서비스가 아니라 저장소가 통째로 들고 있는다 — Supabase 로 옮길 때 여기가
   * 트랜잭션/유니크 제약으로 바뀌면 되고, 호출부는 손대지 않는다.
   */
  async claimSeat(meetingId: string): Promise<SeatClaim> {
    const meeting = meetings.get(meetingId)
    if (!meeting) return { status: "notFound" }
    if (meeting.participants.length >= MEETING_CAPACITY) return { status: "full" }

    const participant: Participant = {
      id: randomUUID(),
      role: roleForSeat(meeting.participants.length),
      token: randomBytes(32).toString("base64url"),
      joinedAt: new Date().toISOString(),
    }
    meeting.participants.push(participant)
    return { status: "claimed", participant: { ...participant } }
  },

  /**
   * 제안을 이력 끝에 붙인다. 자리와 달리 **정원이 없어** 경합이 없다 —
   * 낼 자격이 있는지는 부르는 쪽(서버 액션)이 신원을 확인해 판정한다.
   */
  async addProposal(meetingId: string, input: NewProposal): Promise<Proposal | null> {
    const meeting = meetings.get(meetingId)
    if (!meeting) return null

    const proposal: Proposal = {
      id: randomUUID(),
      participantId: input.participantId,
      kind: input.kind,
      place: { ...input.place },
      createdAt: new Date().toISOString(),
    }
    meeting.proposals.push(proposal)
    return cloneProposal(proposal)
  },

  async findParticipantByToken(
    meetingId: string,
    token: string,
  ): Promise<Participant | null> {
    const participant = meetings
      .get(meetingId)
      ?.participants.find((candidate) => candidate.token === token)
    return participant ? { ...participant } : null
  },
}
