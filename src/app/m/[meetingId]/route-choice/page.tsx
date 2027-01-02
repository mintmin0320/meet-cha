import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { RouteChoice } from "@/features/meeting/trip/ui/RouteChoice"
import { FlowTitle } from "@/shared/ui/FlowTitle"

export default async function RouteChoicePage({
  params,
}: PageProps<"/m/[meetingId]/route-choice">) {
  const { meetingId } = await params
  const { me, trip, spot } = await readTravelerSeat(meetingId, [
    "chooseRoute",
    "setPrize",
  ])

  return (
    <main className="min-h-dvh w-full bg-ground px-[16px] pt-[28px]">
      <FlowTitle>어떤 길로 고생할까요?</FlowTitle>
      <p className="mt-[4px] break-keep text-sm text-muted">
        {me.departure && `${me.departure.label}에서 `}
        {spot.place.label}까지
      </p>
      <RouteChoice
        meetingId={meetingId}
        routes={trip.routes}
        selectedRouteId={trip.selectedRouteId}
      />
    </main>
  )
}
