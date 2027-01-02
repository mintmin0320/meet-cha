import { redirect } from "next/navigation"

import {
  elapsedMinutes,
  liveTripPhase,
} from "@/features/meeting/liveTrip/liveTrip"
import { ArrivalScreen } from "@/features/meeting/liveTrip/ui/ArrivalScreen"
import { LiveTripTracker } from "@/features/meeting/liveTrip/ui/LiveTripTracker"
import { ReportTicketHandover } from "@/features/meeting/liveTrip/ui/ReportTicketHandover"
import { StopSharingButton } from "@/features/meeting/liveTrip/ui/StopSharingButton"
import { tripStepPath } from "@/features/meeting/trip/trip"
import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { AutoRefresh } from "@/shared/ui/AutoRefresh"
import { FlowTitle } from "@/shared/ui/FlowTitle"
import { StartLink } from "@/shared/ui/StartLink"

/**
 * 가는 사람의 가는 중 화면. 만날 곳에 닿으면 같은 주소가 도착 화면이 된다.
 * 출발 전이거나 도착하지 못하고 끝났으면 공유 화면으로 돌려보낸다.
 */
export default async function OnTheWayPage({
  params,
}: PageProps<"/m/[meetingId]/on-the-way">) {
  const { meetingId } = await params
  const { meeting, spot } = await readTravelerSeat(meetingId, ["share"])
  const phase = liveTripPhase(meeting.liveTrip)

  if (phase === "arrived") {
    const draw = spot.gacha?.draw
    return (
      <ArrivalScreen
        title={"만날 곳에\n도착했어요"}
        elapsedMinutes={elapsedMinutes(meeting.liveTrip)}
        draw={draw ? { capsule: draw.capsule, prize: draw.prize } : null}
        footer={
          <>
            {/* 뽑혔든 아니든 끝났다. 앱이 표를 지우고 위치를 더 읽지 않게 한다. */}
            <ReportTicketHandover meetingId={meetingId} onTheWay={false} />
            <StartLink className="mt-auto self-center" />
          </>
        }
      >
        {/* 친구가 뽑으면 새로 고치지 않아도 결과가 보인다. */}
        <AutoRefresh />
        <p className="mt-[32px] break-keep text-[16px] leading-l text-muted">
          친구가 아직 뽑지 않았어요
        </p>
      </ArrivalScreen>
    )
  }
  if (phase !== "onTheWay") redirect(tripStepPath(meetingId, "share"))

  return (
    <main className="flex h-dvh w-full flex-col bg-white px-[16px] pb-[10px] pt-[28px]">
      {/* 위치가 안 올라가는 동안(제자리, 권한 거절)에도 시간이 지나 끝난 것을 알아챈다.
          화면을 꺼 둔 사이 앱이 도착으로 끝냈으면, 돌아오자마자 도착 화면이 된다. */}
      <AutoRefresh intervalSeconds={60} />
      <ReportTicketHandover meetingId={meetingId} onTheWay />
      <FlowTitle>
        만날 곳으로 <br />
        <span className="text-blue01">가는 중</span>이에요
      </FlowTitle>
      <p className="mt-[12px] break-keep text-[16px] leading-l text-muted">
        {spot.place.label}
      </p>
      <LiveTripTracker
        meetingId={meetingId}
        spot={spot.place.coordinates ?? null}
      />
      <StopSharingButton meetingId={meetingId} />
    </main>
  )
}
