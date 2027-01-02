import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { PrizeStep } from "@/features/meeting/trip/ui/PrizeStep"

export default async function GachaCreatePage({
  params,
}: PageProps<"/m/[meetingId]/gacha-create">) {
  const { meetingId } = await params
  await readTravelerSeat(meetingId, ["setPrize"])

  return (
    <main className="flex min-h-dvh w-full flex-col bg-mint03 px-[20px] pb-[10px] pt-[clamp(20px,7dvh,60px)]">
      <h1 className="whitespace-pre-line font-display text-[40px] leading-[1.25] text-capsule">
        {"무엇으로\n갚으라고 할까요?"}
      </h1>
      <PrizeStep meetingId={meetingId} />
    </main>
  )
}
