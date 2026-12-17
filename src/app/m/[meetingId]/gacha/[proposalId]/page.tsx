import { notFound, redirect } from "next/navigation"

import { meetingStore } from "@/features/meeting/meetingStore"
import { readSeatToken } from "@/features/meeting/participantSession"
import { GachaRoom } from "@/features/meeting/proposal/ui/GachaRoom"

export default async function GachaPage({
  params,
}: PageProps<"/m/[meetingId]/gacha/[proposalId]">) {
  const { meetingId, proposalId } = await params

  const meeting = await meetingStore.find(meetingId)
  const proposal = meeting?.proposals.find(
    (candidate) => candidate.id === proposalId,
  )
  if (!meeting || !proposal) notFound()

  // 자리 없는 사람에게 뽑기를 보여 주지 않는다. 약속 화면이 들어가는 문으로 안내한다.
  const token = await readSeatToken(meetingId)
  const me = token
    ? await meetingStore.findParticipantByToken(meetingId, token)
    : null
  if (!me) redirect(`/m/${meetingId}`)

  return <GachaRoom meeting={meeting} proposal={proposal} me={me} />
}
