import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { NoteStep } from "@/features/meeting/trip/ui/NoteStep"
import { FlowTitle } from "@/shared/ui/FlowTitle"

export default async function MessageChoicePage({
  params,
}: PageProps<"/m/[meetingId]/message-choice">) {
  const { meetingId } = await params
  await readTravelerSeat(meetingId, ["writeNote"])

  return (
    <main className="min-h-dvh w-full bg-ground px-[16px] pt-[28px]">
      <FlowTitle>영수증에 한마디 적을까요?</FlowTitle>
      <NoteStep meetingId={meetingId} />
    </main>
  )
}
