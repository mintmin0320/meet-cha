import "server-only"

import { meetingStore } from "../meetingStore"
import { readHeldSeatList } from "../participantSession"

import { ongoingMeeting, type OngoingMeeting } from "./ongoingMeeting"

/**
 * 이 브라우저의 진행 중인 약속. 최근에 연 것부터다.
 *
 * 목록에 적힌 것을 그대로 믿지 않는다 — 약속마다 저장소에 자리를 다시 확인한다.
 * 적힌 값이 진짜 자리가 아니면 그 약속은 보이지 않는다. 읽다가 실패한 약속도 보이지 않는다 —
 * 시작 화면은 새 약속을 만드는 곳이라, 이 목록 때문에 막히면 안 된다.
 */
export async function readOngoingMeetings(): Promise<
  (OngoingMeeting & { token: string })[]
> {
  const seats = await readHeldSeatList()

  const found = await Promise.all(
    seats.map(async ({ meetingId, token }) => {
      try {
        const [meeting, me] = await Promise.all([
          meetingStore.find(meetingId),
          meetingStore.findParticipantByToken(meetingId, token),
        ])
        const ongoing = meeting && me ? ongoingMeeting(meeting, me.id) : null
        return ongoing && { ...ongoing, token }
      } catch (error) {
        // 약속 하나를 못 읽었다고 시작 화면이 고장 화면으로 바뀌면 안 된다. 그 약속만 뺀다.
        console.error(`진행 중인 약속 ${meetingId} 을 읽지 못했다`, error)
        return null
      }
    }),
  )
  return found.filter((meeting) => meeting !== null)
}
