import "server-only"

import type { NextRequest } from "next/server"

import { readLocationReport } from "@/features/meeting/liveTrip/liveTrip"
import { receiveLocation } from "@/features/meeting/liveTrip/locationReceiver"
import {
  matchesReportTicket,
  readReportTicket,
} from "@/features/meeting/liveTrip/reportTicket"
import { meetingStore } from "@/features/meeting/meetingStore"

/**
 * 앱이 올리기 표로 위치를 올린다. **표만 본다** — 자리 쿠키가 같이 와도 쓰지 않는다.
 *
 * 답의 `phase` 가 가는 중이 아니면 앱은 올리기를 그만두고 표를 지운다.
 * 401 은 표가 그 약속의 것이 아니라는 뜻이다(고쳐 썼다, 다른 약속의 표다, 다시 받아 막혔다).
 */
export async function POST(
  request: NextRequest,
  context: RouteContext<"/m/[meetingId]/location">,
) {
  const { meetingId } = await context.params
  const ticket = readReportTicket(request.headers.get("authorization"))

  // 표가 맞기 전에는 약속을 읽지 않는다.
  const savedHash = ticket
    ? await meetingStore.findReportTicketHash(meetingId)
    : null
  if (!matchesReportTicket(ticket, savedHash))
    return Response.json({ error: "badTicket" }, { status: 401 })

  const report = readLocationReport(await request.json().catch(() => null))
  if (!report) return Response.json({ error: "badLocation" }, { status: 400 })

  const meeting = await meetingStore.find(meetingId)
  if (!meeting) return Response.json({ error: "badTicket" }, { status: 401 })

  return Response.json({ phase: await receiveLocation(meeting, report) })
}
