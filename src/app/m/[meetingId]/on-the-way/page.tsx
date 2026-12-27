import { redirect } from "next/navigation"

import { liveTripPhase } from "@/features/meeting/liveTrip/liveTrip"
import { LiveTripTracker } from "@/features/meeting/liveTrip/ui/LiveTripTracker"
import { StopSharingButton } from "@/features/meeting/liveTrip/ui/StopSharingButton"
import { tripStepPath } from "@/features/meeting/trip/trip"
import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { FlowTitle } from "@/shared/ui/FlowTitle"

/** 가는 사람의 가는 중 화면. 가는 중이 아니면(출발 전이거나 끝났으면) 공유 화면으로 돌려보낸다. */
export default async function OnTheWayPage({
  params,
}: PageProps<"/m/[meetingId]/on-the-way">) {
  const { meetingId } = await params
  const { meeting, spot } = await readTravelerSeat(meetingId, ["share"])
  if (liveTripPhase(meeting.liveTrip) !== "onTheWay")
    redirect(tripStepPath(meetingId, "share"))

  return (
    <main className="flex h-dvh w-full flex-col bg-white px-[16px] pb-[10px] pt-[28px]">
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
