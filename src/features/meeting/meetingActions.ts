"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { meetingStore } from "./meetingStore"
import { readSeatToken, seatCookie } from "./participantSession"

/**
 * 약속을 만들고, 만든 사람을 첫 자리(host)에 앉힌 뒤 그 약속으로 보낸다.
 * 자리 배정을 클라이언트가 하지 않는다는 원칙이 여기서부터 시작된다.
 */
export async function createMeeting(): Promise<never> {
  const meeting = await meetingStore.create()
  const claim = await meetingStore.claimSeat(meeting.id)

  if (claim.status !== "claimed") {
    // 방금 만든 약속의 첫 자리라 여기 올 수 없다. 오면 저장소 불변식이 깨진 것이다.
    throw new Error(
      `약속 ${meeting.id} 의 첫 자리를 배정하지 못했다: ${claim.status}`,
    )
  }

  const store = await cookies()
  store.set(seatCookie(meeting.id, claim.participant.token))

  redirect(`/m/${meeting.id}`)
}

/**
 * 초대 링크를 연 사람을 빈 자리에 앉힌다. **자리 배정은 약속 만들기와 여기, 서버 액션에서만 일어난다.**
 *
 * 링크를 여는 것(GET)만으로는 자리를 주지 않는다 — 메신저 미리보기 수집기처럼
 * 사람이 아닌 방문자가 손님 자리를 먹어 버리기 때문이다. 사람이 눌러서 보낸 요청만 앉힌다.
 */
export async function joinMeeting(formData: FormData): Promise<never> {
  const meetingId = formData.get("meetingId")
  if (typeof meetingId !== "string") redirect("/")

  // 이미 자리가 있는데 다시 누른 경우(두 번 누름·뒤로 가기). 자리를 하나 더 먹지 않는다.
  const token = await readSeatToken(meetingId)
  if (token && (await meetingStore.findParticipantByToken(meetingId, token))) {
    redirect(`/m/${meetingId}`)
  }

  const claim = await meetingStore.claimSeat(meetingId)
  if (claim.status === "full") redirect(`/m/${meetingId}/full`)
  // 없는 약속이면 약속 페이지가 404 를 낸다. 여기서 판정을 겹치지 않는다.
  if (claim.status === "notFound") redirect(`/m/${meetingId}`)

  const cookieStore = await cookies()
  cookieStore.set(seatCookie(meetingId, claim.participant.token))

  redirect(`/m/${meetingId}`)
}
