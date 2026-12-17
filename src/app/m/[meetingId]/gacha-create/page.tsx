import { selectedRoute } from "@/features/meeting/trip/trip"
import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { BurdenAnalogy } from "@/features/meeting/trip/ui/BurdenAnalogy"
import { PrizeStep } from "@/features/meeting/trip/ui/PrizeStep"

export default async function GachaCreatePage({
  params,
}: PageProps<"/m/[meetingId]/gacha-create">) {
  const { meetingId } = await params
  const { trip } = await readTravelerSeat(meetingId, ["setPrize"])
  const route = selectedRoute(trip)!

  return (
    <main className="h-full w-full bg-white pb-[96px] pt-[28px]">
      <BurdenAnalogy
        whose="내"
        durationMinutes={route.durationMinutes}
        fareWon={route.fareWon}
      />
      <PrizeStep meetingId={meetingId} />
    </main>
  )
}
