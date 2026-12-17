import { selectedRoute, tripStepPath } from "@/features/meeting/trip/trip"
import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { RouteResult } from "@/features/meeting/trip/ui/RouteResult"
import { FlowTitle } from "@/shared/ui/FlowTitle"

/** 주소 끝의 괄호 안(동·건물명)이 있으면 그걸 짧은 이름으로 쓴다. */
function shortPlaceName(label: string): string {
  return label.match(/\((.*?)\)/)?.[1] ?? label
}

export default async function RouteResultPage({
  params,
}: PageProps<"/m/[meetingId]/route-result">) {
  const { meetingId } = await params
  const { trip, spot } = await readTravelerSeat(meetingId, ["setPrize"])
  const route = selectedRoute(trip)!

  return (
    <main className="h-full w-full bg-white px-[16px] pb-[42px] pt-[28px]">
      <FlowTitle>{`내 여정을\n계산해 보았어요!`}</FlowTitle>
      <RouteResult
        route={route}
        spotName={shortPlaceName(spot.place.label)}
        nextHref={tripStepPath(meetingId, "setPrize")}
      />
    </main>
  )
}
