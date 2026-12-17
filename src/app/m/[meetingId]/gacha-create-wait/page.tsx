import { tripStepPath } from "@/features/meeting/trip/trip"
import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { GachaWait } from "@/features/meeting/gacha/ui/GachaWait"

export default async function GachaCreateWaitPage({
  params,
}: PageProps<"/m/[meetingId]/gacha-create-wait">) {
  const { meetingId } = await params
  await readTravelerSeat(meetingId, ["writeNote"])

  return (
    <GachaWait
      text="뽑기를 등록하는 중이에요!"
      nextHref={tripStepPath(meetingId, "writeNote")}
    />
  )
}
