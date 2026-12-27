import { notFound, redirect } from "next/navigation"

import {
  liveTripPath,
  liveTripPhase,
} from "@/features/meeting/liveTrip/liveTrip"
import { MEETING_CAPACITY } from "@/features/meeting/meeting"
import { meetingStore } from "@/features/meeting/meetingStore"
import { readSeatToken } from "@/features/meeting/participantSession"
import {
  tripDrawView,
  tripResultView,
  tripStep,
  tripStepPath,
} from "@/features/meeting/trip/trip"
import { JoinGate } from "@/features/meeting/ui/JoinGate"
import { MeetingRoom } from "@/features/meeting/proposal/ui/MeetingRoom"
import { TripDrawRoom } from "@/features/meeting/trip/ui/TripDrawRoom"
import { TripResultOnly } from "@/features/meeting/trip/ui/TripResultOnly"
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
    if (meeting.participants.length >= MEETING_CAPACITY) {
      // 자리가 다 찼다. 이미 뽑혔으면 결과만 보여 주고, 아니면 구경도 시키지 않는다.
      const result = tripResultView(meeting)
      if (!result) redirect(`/m/${meetingId}/full`)
      return <TripResultOnly {...result} />
    }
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
    if (liveTripPhase(meeting.liveTrip) === "onTheWay")
      redirect(liveTripPath(meetingId))
    redirect(tripStepPath(meetingId, tripStep(trip, spot.gacha)))
  }

  const view = tripDrawView(meeting)
  if (!view) notFound()
  const { ready, ...shown } = view

  return (
    <>
      {/* 친구가 준비를 마치거나 출발하면 새로 고치지 않아도 보이게 한다. 다 끝난 뒤에는 다시 받지 않는다. */}
      {(shown.live === "before" || shown.live === "onTheWay") && (
        <AutoRefresh intervalSeconds={5} />
      )}
      {/* 준비가 끝나는 순간 새로 띄운다 — 먼저 들어와 기다리던 사람에게도 한마디가 먼저 뜨게. */}
      <TripDrawRoom
        key={ready ? "ready" : "waiting"}
        meetingId={meetingId}
        {...shown}
      />
    </>
  )
}
