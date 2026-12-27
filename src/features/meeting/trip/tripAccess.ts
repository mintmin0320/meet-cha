import "server-only"

import { notFound, redirect } from "next/navigation"

import type { Meeting, Participant, Proposal } from "../meeting"
import { meetingStore } from "../meetingStore"
import { readSeatToken } from "../participantSession"
import { tripStep, tripStepPath, type Trip, type TripStep } from "./trip"

export type TripSeat = {
  meeting: Meeting
  me: Participant
  trip: Trip
  /** 만날 곳을 담은 제안. 뽑기가 여기에 붙는다. */
  spot: Proposal
  isTraveler: boolean
}

/**
 * 약속과, 이 브라우저가 그 약속의 누구인지를 **같이** 읽는다. 둘은 서로를 기다릴 까닭이 없다.
 * 몇 초마다 불리는 길(받는 사람의 약속 화면, 위치 올리기)이 여기를 쓴다.
 */
export async function readMeetingAndSeat(
  meetingId: string,
): Promise<{ meeting: Meeting | null; me: Participant | null }> {
  const [meeting, me] = await Promise.all([
    meetingStore.find(meetingId),
    readSeatToken(meetingId).then((token) =>
      token ? meetingStore.findParticipantByToken(meetingId, token) : null,
    ),
  ])
  return { meeting, me }
}

/**
 * 여정 화면에 들어온 사람이 누구인지 읽는다. 자리가 없거나 여정이 없는 약속이면
 * 약속 화면으로 돌려보낸다 — 거기서 들어가는 문이나 알맞은 화면을 안내한다.
 */
export async function readTripSeat(meetingId: string): Promise<TripSeat> {
  const meeting = await meetingStore.find(meetingId)
  if (!meeting) notFound()

  const token = await readSeatToken(meetingId)
  const me = token
    ? await meetingStore.findParticipantByToken(meetingId, token)
    : null
  const trip = meeting.trip
  const spot = meeting.proposals.find(
    (proposal) => proposal.id === trip?.proposalId,
  )
  if (!me || !trip || !spot) redirect(`/m/${meetingId}`)

  return { meeting, me, trip, spot, isTraveler: trip.travelerId === me.id }
}

/**
 * 가는 사람만 보는 화면의 문지기. 가는 사람이 아니면 약속 화면으로 보내고,
 * 아직 올 차례가 아닌 걸음이면 지금 해야 할 걸음으로 보낸다.
 */
export async function readTravelerSeat(
  meetingId: string,
  allowedSteps: TripStep[],
): Promise<TripSeat> {
  const seat = await readTripSeat(meetingId)
  if (!seat.isTraveler) redirect(`/m/${meetingId}`)

  const step = tripStep(seat.trip, seat.spot.gacha)
  if (!allowedSteps.includes(step)) redirect(tripStepPath(meetingId, step))

  return seat
}

/**
 * 가는 사람의 서버 액션들이 함께 쓰는 앞단. **화면에 폼이 떠 있다는 건 권한 근거가 못 된다** —
 * 자리 쿠키로 누구인지 확인하고, 그 사람이 이 여정의 가는 사람인지 여기서 다시 본다.
 */
export async function readTravelerContext(formData: FormData) {
  const meetingId = formData.get("meetingId")
  if (typeof meetingId !== "string") return null

  const token = await readSeatToken(meetingId)
  const me = token
    ? await meetingStore.findParticipantByToken(meetingId, token)
    : null
  const meeting = await meetingStore.find(meetingId)
  const trip = meeting?.trip
  const spot = meeting?.proposals.find(
    (proposal) => proposal.id === trip?.proposalId,
  )
  if (!me || !meeting || !trip || !spot || trip.travelerId !== me.id)
    return null

  return { meetingId, me, meeting, trip, spot }
}

export const noSeatError =
  "이 약속의 가는 사람만 할 수 있어요. 처음부터 다시 해 주세요."
