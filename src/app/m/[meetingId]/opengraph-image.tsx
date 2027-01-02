import { formatElapsed } from "@/features/meeting/liveTrip/liveTrip"
import { meetingStore } from "@/features/meeting/meetingStore"
import { readInvite } from "@/features/meeting/trip/invite"
import {
  drawDefaultPreview,
  drawInvitePreview,
  previewSize,
} from "@/shared/ui/previewImage"

export const alt = "밋챠 초대"
export const size = previewSize
export const contentType = "image/png"

/** 초대 링크의 미리보기 그림. 보낼 준비를 마치지 않았거나 약속을 못 읽으면 기본 그림이다. */
export default async function InvitePreviewImage({
  params,
}: {
  params: Promise<{ meetingId: string }>
}) {
  const { meetingId } = await params
  const invite = readInvite(
    await meetingStore.find(meetingId).catch(() => null),
  )
  if (!invite) return drawDefaultPreview()

  return drawInvitePreview({
    time: formatElapsed(invite.durationMinutes),
    fareWon: invite.fareWon,
    transferCount: invite.transferCount,
  })
}
