"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { meetingStore } from "./meetingStore"
import { seatCookie } from "./participantSession"

/**
 * 약속을 만들고, 만든 사람을 첫 자리(host)에 앉힌 뒤 그 약속으로 보낸다.
 * 자리 배정을 클라이언트가 하지 않는다는 원칙이 여기서부터 시작된다.
 */
export async function createMeeting(): Promise<never> {
  const meeting = await meetingStore.create()
  const claim = await meetingStore.claimSeat(meeting.id)

  if (claim.status !== "claimed") {
    // 방금 만든 약속의 첫 자리라 여기 올 수 없다. 오면 저장소 불변식이 깨진 것이다.
    throw new Error(`약속 ${meeting.id} 의 첫 자리를 배정하지 못했다: ${claim.status}`)
  }

  const store = await cookies()
  store.set(seatCookie(meeting.id, claim.participant.token))

  redirect(`/m/${meeting.id}`)
}
