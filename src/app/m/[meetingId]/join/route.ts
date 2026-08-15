import { NextResponse } from "next/server"

import { meetingStore } from "@/features/meeting/meetingStore"
import { readSeatToken, seatCookie } from "@/features/meeting/participantSession"
import { BASE_URL } from "@/shared/config/env"

/**
 * 초대 링크를 연 사람에게 빈 자리를 배정한다.
 *
 * 자리 배정이 라우트 핸들러인 이유: 서버 컴포넌트는 렌더 중 쿠키를 심을 수 없고,
 * 미들웨어는 다른 런타임이라 저장소를 못 본다. 이 한 곳만 쿠키를 발급한다.
 */
export async function GET(
  _request: Request,
  context: RouteContext<"/m/[meetingId]/join">,
) {
  const { meetingId } = await context.params
  const meetingUrl = new URL(`/m/${meetingId}`, BASE_URL)

  const meeting = await meetingStore.find(meetingId)
  // 없는 약속이면 약속 페이지가 404 를 낸다. 여기서 판정을 겹치지 않는다.
  if (!meeting) return NextResponse.redirect(meetingUrl)

  // 이미 자리가 있는데 다시 들어온 경우(새로고침·재접속). 자리를 하나 더 먹지 않는다.
  const token = await readSeatToken(meetingId)
  if (token && (await meetingStore.findParticipantByToken(meetingId, token))) {
    return NextResponse.redirect(meetingUrl)
  }

  const claim = await meetingStore.claimSeat(meetingId)
  if (claim.status !== "claimed") {
    return NextResponse.redirect(new URL(`/m/${meetingId}/full`, BASE_URL))
  }

  const response = NextResponse.redirect(meetingUrl)
  response.cookies.set(seatCookie(meetingId, claim.participant.token))
  return response
}
