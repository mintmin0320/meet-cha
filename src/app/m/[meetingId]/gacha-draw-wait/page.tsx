import { redirect } from "next/navigation"

import { readTripSeat } from "@/features/meeting/trip/tripAccess"
import { GachaWait } from "@/features/meeting/gacha/ui/GachaWait"

export default async function GachaDrawWaitPage({
  params,
}: PageProps<"/m/[meetingId]/gacha-draw-wait">) {
  const { meetingId } = await params
  const { spot } = await readTripSeat(meetingId)
  // 뽑지 않고 이 주소만 열면 보여 줄 결과가 없다.
  if (!spot.gacha?.draw) redirect(`/m/${meetingId}`)

  return <GachaWait text="뽑기를 뽑는 중이에요!" nextHref={`/m/${meetingId}`} />
}
