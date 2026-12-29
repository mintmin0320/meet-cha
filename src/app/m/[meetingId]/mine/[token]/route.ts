import { redirect } from "next/navigation"
import type { NextRequest } from "next/server"

import { meetingStore } from "@/features/meeting/meetingStore"
import { keepSeat } from "@/features/meeting/participantSession"

/**
 * 내 링크를 열었다. 증명이 진짜 자리면 이 브라우저에 그 자리를 심고 약속으로 보낸다 —
 * 브라우저나 기기가 바뀌어도, 쿠키가 지워져도 이 링크로 돌아온다.
 *
 * 여는 것만으로 저장소는 바뀌지 않는다. 읽기만 한다 — 미리보기 수집기가 열어도 약속은 그대로다.
 * 증명이 틀리면 아무것도 심지 않고 약속으로 보낸다. 거기서는 자리 없는 사람으로 보인다.
 */
export async function GET(
  _request: NextRequest,
  context: RouteContext<"/m/[meetingId]/mine/[token]">,
) {
  const { meetingId, token } = await context.params

  const seat = await meetingStore.findParticipantByToken(meetingId, token)
  if (seat) await keepSeat(meetingId, token)

  redirect(`/m/${meetingId}`)
}
