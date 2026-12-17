import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { NoteStep } from "@/features/meeting/trip/ui/NoteStep"
import { FlowTitle } from "@/shared/ui/FlowTitle"

export default async function MessageChoicePage({
  params,
}: PageProps<"/m/[meetingId]/message-choice">) {
  const { meetingId } = await params
  await readTravelerSeat(meetingId, ["writeNote"])

  return (
    <main className="h-dvh w-full bg-white px-[16px] pt-[28px]">
      <FlowTitle>
        친구에게 전달하기 전, <br />
        <span className="text-blue01">한마디</span>를 남겨볼까요?
      </FlowTitle>
      <NoteStep meetingId={meetingId} />
    </main>
  )
}
