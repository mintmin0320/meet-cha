import "server-only"

import type { NextRequest } from "next/server"

import { meetingStore } from "@/features/meeting/meetingStore"
import { readMeetingAndSeat } from "@/features/meeting/trip/tripAccess"

/**
 * 가는 사람이 올리기 표를 받는다. 자리 쿠키로 가는 사람인지 보고, 가는 중일 때만 준다.
 * 다시 받으면 새 표를 주고 옛 표는 막힌다.
 */
export async function POST(
  _request: NextRequest,
  context: RouteContext<"/m/[meetingId]/report-ticket">,
) {
  const { meetingId } = await context.params

  const { meeting, me } = await readMeetingAndSeat(meetingId)
  if (!meeting?.trip || !me || meeting.trip.travelerId !== me.id)
    return Response.json({ error: "notTraveler" }, { status: 403 })

  // 가는 중인지는 저장소가 쓰는 순간에 판정한다. 출발 전이거나 끝났으면 표가 없다.
  const ticket = await meetingStore.issueReportTicket(meetingId)
  if (!ticket) return Response.json({ error: "notOnTheWay" }, { status: 409 })

  return Response.json({ ticket })
}
