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
      text={"캡슐을\n섞고 있어요"}
      nextHref={tripStepPath(meetingId, "writeNote")}
    />
  )
}
