"use client"

import { useEffect } from "react"

import { nativeBridge } from "@/shared/bridge/nativeBridge"

import { createTicketHandover } from "../ticketHandover"

const ASK_TIMEOUT_MS = 10_000

const handover = createTicketHandover({
  post: nativeBridge && ((message) => nativeBridge?.post(message)),
  async ask(meetingId) {
    const response = await fetch(`/m/${meetingId}/report-ticket`, {
      method: "POST",
      signal: AbortSignal.timeout(ASK_TIMEOUT_MS),
    })
    // 가는 사람이 아니거나(403) 가는 중이 아니다(409). 다시 물어도 같다.
    if (response.status === 403 || response.status === 409) return null
    if (!response.ok) throw new Error(`올리기 표 받기 실패 ${response.status}`)

    const body: { ticket: string } = await response.json()
    return body.ticket
  },
  onMissing: (listener) =>
    nativeBridge?.subscribe((message) => {
      if (message.type === "reportTicket.missing") listener()
    }) ?? (() => {}),
  setTimer: (run, delayMs) => window.setTimeout(run, delayMs),
  clearTimer: (timer) => window.clearTimeout(timer as number),
})

/** 앱이 가진 표를 가는 중인지에 맞춘다. 그만 시도하게 하는 함수를 돌려준다. */
function matchTicket(meetingId: string, onTheWay: boolean): () => void {
  if (onTheWay) return handover.handOver(meetingId)
  handover.drop(meetingId)
  return () => {}
}

type ReportTicketHandoverProps = {
  meetingId: string
  /** 가는 중이면 표를 넘기고, 끝났으면 지우라고 한다 */
  onTheWay: boolean
}

/**
 * 가는 사람의 화면에 놓인다. 앱 안이면 올리기 표를 지금 상태에 맞춘다.
 * 아무것도 그리지 않고, 브라우저에서는 아무 일도 하지 않는다.
 */
export function ReportTicketHandover({
  meetingId,
  onTheWay,
}: ReportTicketHandoverProps) {
  // 앱의 저장소(React 바깥)를 이 화면이 아는 상태에 맞춘다.
  useEffect(() => matchTicket(meetingId, onTheWay), [meetingId, onTheWay])

  return null
}
