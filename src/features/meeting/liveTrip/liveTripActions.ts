"use server"

import { redirect } from "next/navigation"

import { meetingStore } from "../meetingStore"
import { geocoder } from "../trip/geocoder"
import { tripStep, tripStepPath, type TripStepResult } from "../trip/trip"
import {
  noSeatError,
  readMeetingAndSeat,
  readTravelerContext,
} from "../trip/tripAccess"
import {
  checkDepart,
  liveTripPath,
  liveTripPhase,
  reachesSpot,
  readLocationReport,
  spotLookup,
  type LiveTripPhase,
} from "./liveTrip"

const spotUnknownError = "만날 곳의 위치를 찾지 못해서 출발할 수 없어요."

/**
 * 가는 사람이 출발한다. **누르는 것이 위치 공유 동의다** — 이 전에는 위치가 서버로 가지 않는다.
 * 한 약속에서 한 번뿐이다. 가는 중에 다시 누르면 가는 중 화면으로 가고, 끝난 뒤에는 못 누른다.
 */
export async function departTrip(
  _previous: TripStepResult,
  formData: FormData,
): Promise<TripStepResult> {
  const context = await readTravelerContext(formData)
  if (!context) return { error: noSeatError }

  const check = checkDepart({
    isTraveler: true,
    step: tripStep(context.trip, context.spot.gacha),
    liveTrip: context.meeting.liveTrip,
  })
  if (!check.ok) {
    if (check.reason === "alreadyDeparted")
      redirect(liveTripPath(context.meetingId))
    if (check.reason === "over")
      return { error: "이미 끝난 약속이에요. 다시 출발할 수 없어요." }
    if (check.reason === "notReady")
      return { error: "뽑기를 공유할 준비를 먼저 마쳐 주세요." }
    return { error: noSeatError }
  }

  // 좌표를 저장하기 전에 만든 약속은 여기서 채운다. 남은 거리와 도착 판정이 이 좌표로 계산된다.
  const lookup = spotLookup(context.spot.place)
  if (lookup.status === "unknown") return { error: spotUnknownError }
  if (lookup.status === "lookUp") {
    const found = await geocoder.locate(lookup.roadAddress)
    if (found.status !== "found") return { error: spotUnknownError }

    await meetingStore.setProposalPlace(context.meetingId, context.spot.id, {
      ...context.spot.place,
      coordinates: found.coordinates,
    })
  }

  await meetingStore.depart(context.meetingId)

  redirect(liveTripPath(context.meetingId))
}

/**
 * 가는 사람이 공유를 직접 끈다. 끄면 이 약속에서는 다시 출발하지 못한다 —
 * 그래서 화면이 누르기 전에 한 번 더 묻는다. 이미 끝났으면 아무것도 바꾸지 않는다.
 */
export async function stopLiveTrip(formData: FormData): Promise<never> {
  const context = await readTravelerContext(formData)
  if (!context) redirect("/")

  await meetingStore.endLiveTrip(context.meetingId, "stopped")

  redirect(tripStepPath(context.meetingId, "share"))
}

/**
 * 가는 사람의 기기가 위치를 올린다. 가는 중인 동안에만 받는다 — 출발 전이나 끝난 뒤에 온 것은 버린다.
 * 화면이 떠 있다는 건 권한 근거가 못 된다. 자리 쿠키로 가는 사람인지 여기서 다시 본다.
 *
 * 돌려주는 것은 이 위치를 받은 뒤의 약속 당일 상태다. 가는 중이 아니게 됐으면(도착, 시간 초과) 기기가 올리기를 그만둔다.
 * 가는 사람이 아니면 null.
 */
export async function reportLocation(
  meetingId: unknown,
  input: unknown,
): Promise<{ phase: LiveTripPhase } | null> {
  if (typeof meetingId !== "string") return null

  const { meeting, me } = await readMeetingAndSeat(meetingId)
  if (!meeting?.trip || !me || meeting.trip.travelerId !== me.id) return null

  const phase = liveTripPhase(meeting.liveTrip)
  const report = readLocationReport(input)
  const spot = meeting.proposals.find(
    (proposal) => proposal.id === meeting.trip?.proposalId,
  )
  if (phase !== "onTheWay" || !report || !spot) return { phase }

  // 받을지 말지는 저장소가 쓰는 순간에 판정한다(끝났는지, 더 나중에 잰 것인지).
  // 만날 곳에 닿았으면 그 쓰기가 도착으로 끝낸다 — 기기는 돌려받은 상태를 보고 올리기를 그만둔다.
  const recorded = await meetingStore.recordLocation(meetingId, report, {
    reachesSpot: reachesSpot(report, spot.place),
  })
  return { phase: recorded ? liveTripPhase(recorded) : phase }
}
