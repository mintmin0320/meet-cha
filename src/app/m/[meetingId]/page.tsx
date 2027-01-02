import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"

import {
  liveTripPath,
  liveTripPhase,
} from "@/features/meeting/liveTrip/liveTrip"
import { ArrivalScreen } from "@/features/meeting/liveTrip/ui/ArrivalScreen"
import { MEETING_CAPACITY } from "@/features/meeting/meeting"
import { meetingStore } from "@/features/meeting/meetingStore"
import { invitePreview, readInvite } from "@/features/meeting/trip/invite"
import {
  tripDrawView,
  tripStep,
  tripStepPath,
} from "@/features/meeting/trip/trip"
import { readMeetingAndSeat } from "@/features/meeting/trip/tripAccess"
import { JoinGate } from "@/features/meeting/ui/JoinGate"
import { MeetingRoom } from "@/features/meeting/proposal/ui/MeetingRoom"
import { DrawForm } from "@/features/meeting/trip/ui/DrawForm"
import { TripDrawRoom } from "@/features/meeting/trip/ui/TripDrawRoom"
import { AutoRefresh } from "@/shared/ui/AutoRefresh"

/** 초대 링크를 메신저에 붙이면 뜨는 제목과 설명. 그림은 옆의 `opengraph-image` 가 그린다. */
export async function generateMetadata({
  params,
}: PageProps<"/m/[meetingId]">): Promise<Metadata> {
  const { meetingId } = await params
  const invite = readInvite(await meetingStore.find(meetingId))
  return invite ? invitePreview(invite) : {}
}

/**
 * 초대 링크가 가리키는 곳. 누가 열었느냐에 따라 보여 줄 것이 갈린다.
 *
 * 가는 사람이 정해진 약속은 **링크를 가진 누구나 본다** — 자리를 잡는 단계가 없고 정원도 없다.
 * 한마디, 뽑기 결과, 가는 중의 거리와 점까지 같은 것을 본다. 뽑기만 먼저 누른 한 사람의 것이다.
 *
 * 자리 배정은 여기서 하지 않는다. 여는 것만으로 자리를 주면 미리보기 수집기 같은
 * 사람 아닌 방문자가 자리를 먹는다. 자리는 뽑기를 누를 때 서버 액션이 준다.
 */
export default async function MeetingPage({
  params,
}: PageProps<"/m/[meetingId]">) {
  const { meetingId } = await params

  // 받는 사람의 화면은 몇 초마다 다시 받는다. 약속과 자리를 차례로 기다리지 않는다.
  const { meeting, me } = await readMeetingAndSeat(meetingId)
  if (!meeting) notFound()

  // 제안을 주고받아 정하는 약속 — 두 자리뿐이고, 들어가는 문을 눌러야 앉는다.
  const trip = meeting.trip
  if (!trip) {
    if (me) return <MeetingRoom meeting={meeting} me={me} />
    if (meeting.participants.length >= MEETING_CAPACITY)
      redirect(`/m/${meetingId}/full`)
    return <JoinGate meetingId={meetingId} />
  }

  // 가는 사람이 정해진 약속 — 가는 사람은 하던 걸음으로, 받은 사람은 뽑는 화면으로
  const spot = meeting.proposals.find(
    (proposal) => proposal.id === trip.proposalId,
  )
  if (!spot) notFound()
  if (trip.travelerId === me?.id) {
    // 가는 중이거나 도착했으면 그 화면이 제자리다.
    const phase = liveTripPhase(meeting.liveTrip)
    if (phase === "onTheWay" || phase === "arrived")
      redirect(liveTripPath(meetingId))
    redirect(tripStepPath(meetingId, tripStep(trip, spot.gacha)))
  }

  const view = tripDrawView(meeting, new Date())
  if (!view) notFound()
  const { ready, ...shown } = view

  // 가는 사람이 도착했다 — 걸린 시간과 뽑기 결과. 아직 안 뽑았으면 결과 대신 뽑기를 권하고,
  // 다른 사람이 뽑으면 보이도록 뽑힐 때까지 다시 받는다.
  if (shown.live === "arrived") {
    return (
      <>
        {!shown.draw && <AutoRefresh intervalSeconds={5} />}
        <ArrivalScreen
          title={"친구가\n도착했어요"}
          elapsedMinutes={shown.elapsedMinutes}
          draw={shown.draw}
        >
          <p className="mt-[32px] break-keep text-base leading-l text-ink">
            아직 뽑지 않았어요. 친구가 도착했으니 이제 뽑아 볼까요?
          </p>
          <DrawForm meetingId={meetingId} />
        </ArrivalScreen>
      </>
    )
  }

  return (
    <>
      {/* 친구가 준비를 마치거나 출발하면, 그리고 다른 사람이 뽑으면 새로 고치지 않아도 보이게 한다.
          공유가 끝났고 뽑기도 끝났으면 더 바뀔 것이 없어 다시 받지 않는다. */}
      {(!shown.draw ||
        shown.live === "before" ||
        shown.live === "onTheWay") && <AutoRefresh intervalSeconds={5} />}
      {/* 준비가 끝나는 순간과 뽑힌 순간에 새로 띄운다 — 먼저 들어와 기다리던 사람에게도 한마디가 먼저 뜨고,
          다른 사람이 뽑았을 때 보고 있던 모두에게 결과가 저절로 뜨게. */}
      <TripDrawRoom
        key={shown.draw ? "drawn" : ready ? "ready" : "waiting"}
        meetingId={meetingId}
        {...shown}
      />
    </>
  )
}
