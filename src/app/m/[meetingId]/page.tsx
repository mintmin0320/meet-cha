import { notFound, redirect } from "next/navigation"

import { MEETING_CAPACITY } from "@/features/meeting/meeting"
import { meetingStore } from "@/features/meeting/meetingStore"
import { readSeatToken } from "@/features/meeting/participantSession"
import {
  selectedRoute,
  tripStep,
  tripStepPath,
} from "@/features/meeting/trip/trip"
import { JoinGate } from "@/features/meeting/ui/JoinGate"
import { MeetingRoom } from "@/features/meeting/proposal/ui/MeetingRoom"
import { TripDrawRoom } from "@/features/meeting/trip/ui/TripDrawRoom"
import { TripJoinGate } from "@/features/meeting/ui/TripJoinGate"
import { AutoRefresh } from "@/shared/ui/AutoRefresh"

/**
 * 초대 링크가 가리키는 곳. 누가 열었느냐에 따라 보여 줄 것이 갈린다.
 *
 * 자리 배정은 여기서 하지 않는다. 여는 것만으로 자리를 주면 미리보기 수집기 같은
 * 사람 아닌 방문자가 자리를 먹는다. 자리 없는 방문자에게는 들어가는 문만 보여 주고,
 * 눌렀을 때 서버 액션이 배정한다.
 */
export default async function MeetingPage({
  params,
}: PageProps<"/m/[meetingId]">) {
  const { meetingId } = await params

  const meeting = await meetingStore.find(meetingId)
  if (!meeting) notFound()

  const token = await readSeatToken(meetingId)
  const me = token
    ? await meetingStore.findParticipantByToken(meetingId, token)
    : null
  if (!me) {
    if (meeting.participants.length >= MEETING_CAPACITY)
      redirect(`/m/${meetingId}/full`)
    return meeting.trip ? (
      <TripJoinGate meetingId={meetingId} />
    ) : (
      <JoinGate meetingId={meetingId} />
    )
  }

  // 제안을 주고받아 정하는 약속
  const trip = meeting.trip
  if (!trip) return <MeetingRoom meeting={meeting} me={me} />

  // 가는 사람이 정해진 약속 — 가는 사람은 하던 걸음으로, 받은 사람은 뽑는 화면으로
  const spot = meeting.proposals.find(
    (proposal) => proposal.id === trip.proposalId,
  )
  if (!spot) notFound()
  if (trip.travelerId === me.id) {
    redirect(tripStepPath(meetingId, tripStep(trip, spot.gacha)))
  }

  const route = selectedRoute(trip)
  const ready = tripStep(trip, spot.gacha) === "share"

  return (
    <>
      {/* 친구가 아직 준비 중이면 끝났을 때 저절로 열리게 한다. */}
      {!ready && <AutoRefresh />}
      {/* 준비가 끝나는 순간 새로 띄운다 — 먼저 들어와 기다리던 사람에게도 한마디가 먼저 뜨게. */}
      <TripDrawRoom
        key={ready ? "ready" : "waiting"}
        meetingId={meetingId}
        durationMinutes={route?.durationMinutes ?? 0}
        fareWon={route?.fareWon ?? 0}
        prize={ready ? (spot.gacha?.prize ?? null) : null}
        note={ready ? trip.note : null}
        draw={
          spot.gacha?.draw
            ? { capsule: spot.gacha.draw.capsule, prize: spot.gacha.draw.prize }
            : null
        }
      />
    </>
  )
}
