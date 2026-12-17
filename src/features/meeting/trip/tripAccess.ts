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
