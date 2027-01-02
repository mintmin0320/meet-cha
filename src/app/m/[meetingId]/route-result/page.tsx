import {
  selectedRoute,
  shortPlaceName,
  tripStepPath,
} from "@/features/meeting/trip/trip"
import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { RouteResult } from "@/features/meeting/trip/ui/RouteResult"

export default async function RouteResultPage({
  params,
}: PageProps<"/m/[meetingId]/route-result">) {
  const { meetingId } = await params
  const { trip, spot } = await readTravelerSeat(meetingId, ["setPrize"])
  const route = selectedRoute(trip)!

  return (
    <main className="flex min-h-dvh w-full flex-col bg-blue01 px-[20px] pb-[10px] pt-[clamp(28px,8dvh,64px)]">
      <RouteResult
        route={route}
        spotName={shortPlaceName(spot.place.label)}
        nextHref={tripStepPath(meetingId, "setPrize")}
      />
    </main>
  )
}
