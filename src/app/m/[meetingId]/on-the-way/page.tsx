import { redirect } from "next/navigation"

import {
  elapsedMinutes,
  liveTripPhase,
} from "@/features/meeting/liveTrip/liveTrip"
import { LiveTripTracker } from "@/features/meeting/liveTrip/ui/LiveTripTracker"
import { ReportTicketHandover } from "@/features/meeting/liveTrip/ui/ReportTicketHandover"
import { TravelerArrival } from "@/features/meeting/liveTrip/ui/TravelerArrival"
import { StopSharingButton } from "@/features/meeting/liveTrip/ui/StopSharingButton"
import { selectedRoute, tripStepPath } from "@/features/meeting/trip/trip"
import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { AutoRefresh } from "@/shared/ui/AutoRefresh"
import { ButtonLink } from "@/shared/ui/ButtonLink"

/**
 * 가는 사람의 가는 중 화면. 만날 곳에 닿으면 같은 주소가 도착 화면이 된다.
 * 출발 전이거나 도착하지 못하고 끝났으면 공유 화면으로 돌려보낸다.
 */
export default async function OnTheWayPage({
  params,
}: PageProps<"/m/[meetingId]/on-the-way">) {
  const { meetingId } = await params
  const { meeting, trip, spot } = await readTravelerSeat(meetingId, ["share"])
  const phase = liveTripPhase(meeting.liveTrip)

  if (phase === "arrived") {
    const draw = spot.gacha?.draw
    return (
      <TravelerArrival
        route={selectedRoute(trip)}
        elapsedMinutes={elapsedMinutes(meeting.liveTrip)}
        draw={draw ? { capsule: draw.capsule, prize: draw.prize } : null}
      >
        {/* 친구가 뽑으면 새로 고치지 않아도 결과가 보인다. */}
        {!draw && <AutoRefresh />}
        {/* 뽑혔든 아니든 끝났다. 앱이 표를 지우고 위치를 더 읽지 않게 한다. */}
        <ReportTicketHandover meetingId={meetingId} onTheWay={false} />
        <ButtonLink href="/" theme="lift" className="w-full">
          처음으로
        </ButtonLink>
      </TravelerArrival>
    )
  }
  if (phase !== "onTheWay") redirect(tripStepPath(meetingId, "share"))

  return (
    <main className="flex min-h-dvh w-full flex-col bg-blue01 px-[20px] pb-[10px] pt-[clamp(20px,6dvh,56px)]">
      {/* 위치가 안 올라가는 동안(제자리, 권한 거절)에도 시간이 지나 끝난 것을 알아챈다.
          화면을 꺼 둔 사이 앱이 도착으로 끝냈으면, 돌아오자마자 도착 화면이 된다. */}
      <AutoRefresh intervalSeconds={60} />
      <ReportTicketHandover meetingId={meetingId} onTheWay />
      <LiveTripTracker
        meetingId={meetingId}
        spotLabel={spot.place.label}
        spot={spot.place.coordinates ?? null}
      />
      <StopSharingButton meetingId={meetingId} />
    </main>
  )
}
