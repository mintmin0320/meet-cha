import "server-only"

import { meetingStore } from "../meetingStore"
import { readHeldSeatList } from "../participantSession"

import { ongoingMeeting, type OngoingMeeting } from "./ongoingMeeting"

/**
 * 이 브라우저의 진행 중인 약속. 최근에 연 것부터다.
 *
 * 목록에 적힌 것을 그대로 믿지 않는다 — 약속마다 저장소에 자리를 다시 확인한다.
 * 적힌 값이 진짜 자리가 아니면 그 약속은 보이지 않는다.
 */
export async function readOngoingMeetings(): Promise<OngoingMeeting[]> {
  const seats = await readHeldSeatList()

  const found = await Promise.all(
    seats.map(async ({ meetingId, token }) => {
      const [meeting, me] = await Promise.all([
        meetingStore.find(meetingId),
        meetingStore.findParticipantByToken(meetingId, token),
      ])
      return meeting && me ? ongoingMeeting(meeting, me.id) : null
    }),
  )
  return found.filter((meeting) => meeting !== null)
}
