import { liveTripPhase } from "../liveTrip/liveTrip"
import type { Meeting } from "../meeting"

import { tripStep } from "./trip"

/**
 * 시작 화면에 보이는 「진행 중인 약속」 하나. 앱을 껐다 켜거나 화면에서 나갔다 와도
 * 하던 약속으로 돌아가는 길이다.
 */
export type OngoingMeeting = {
  meetingId: string
  /** 만날 곳의 이름 */
  place: string
  status: OngoingStatus
}

/** 지금 어디까지 왔나. 앞의 넷은 가는 사람이, 뒤의 넷은 받는 사람이 본다. */
export type OngoingStatus =
  | "making"
  | "waitingDraw"
  | "beforeDeparture"
  | "onTheWay"
  | "friendMaking"
  | "yourDraw"
  | "friendBeforeDeparture"
  | "friendOnTheWay"

/**
 * 이 약속이 그 사람에게 진행 중인가, 그렇다면 어디까지 왔나.
 *   · 도착했거나 공유를 끈 약속은 끝난 것이다 — 보이지 않는다
 *   · 가는 사람이 정해지지 않은 약속(주고받아 정하는 흐름)은 들어가는 화면이 없어 보이지 않는다
 */
export function ongoingMeeting(
  meeting: Meeting,
  participantId: string,
): OngoingMeeting | null {
  const trip = meeting.trip
  const spot = meeting.proposals.find(
    (proposal) => proposal.id === trip?.proposalId,
  )
  if (!trip || !spot) return null

  const phase = liveTripPhase(meeting.liveTrip)
  if (phase === "arrived" || phase === "ended") return null

  const isTraveler = trip.travelerId === participantId
  const ready = tripStep(trip, spot.gacha) === "share"
  const drawn = Boolean(spot.gacha?.draw)

  // 받는 쪽의 자리는 뽑기를 누를 때 생긴다. 그래서 `friendMaking` 과 `yourDraw` 는
  // 자리만 받고 뽑지 못한 경우(요청이 끊겼거나, 들어가는 문이 있던 때의 약속)에만 나온다.
  const status: OngoingStatus = isTraveler
    ? phase === "onTheWay"
      ? "onTheWay"
      : !ready
        ? "making"
        : drawn
          ? "beforeDeparture"
          : "waitingDraw"
    : phase === "onTheWay"
      ? "friendOnTheWay"
      : !ready
        ? "friendMaking"
        : drawn
          ? "friendBeforeDeparture"
          : "yourDraw"

  return { meetingId: meeting.id, place: spot.place.label, status }
}
