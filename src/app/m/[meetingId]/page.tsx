import { notFound, redirect } from "next/navigation"

import { meetingStore } from "@/features/meeting/meetingStore"
import { readSeatToken } from "@/features/meeting/participantSession"
import { MeetingRoom } from "@/features/meeting/ui/MeetingRoom"

/**
 * 자리 배정은 여기서 하지 않는다 — 서버 컴포넌트는 렌더 중에 쿠키를 심을 수 없다.
 * 자리 없는 방문자는 `join` 라우트로 보내고, 거기서 배정 후 돌아온다.
 */
export default async function MeetingPage({ params }: PageProps<"/m/[meetingId]">) {
  const { meetingId } = await params

  const meeting = await meetingStore.find(meetingId)
  if (!meeting) notFound()

  const token = await readSeatToken(meetingId)
  const me = token ? await meetingStore.findParticipantByToken(meetingId, token) : null
  if (!me) redirect(`/m/${meetingId}/join`)

  return <MeetingRoom meeting={meeting} me={me} />
}
