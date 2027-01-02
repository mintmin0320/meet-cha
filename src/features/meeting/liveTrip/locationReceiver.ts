import "server-only"

import type { Meeting } from "../meeting"
import { meetingStore } from "../meetingStore"

import {
  capMeasuredAt,
  liveTripPhase,
  reachesSpot,
  readLocationReport,
  type LiveTripPhase,
} from "./liveTrip"

/**
 * 올라온 위치를 받는다. 웹(자리 쿠키)과 앱(올리기 표)이 같은 판정을 지난다.
 * **누가 올렸는지는 부르는 쪽이 먼저 확인한다.**
 *
 * 돌려주는 것은 받은 뒤의 약속 당일 상태다. 가는 중이 아니면 기기가 올리기를 그만둔다.
 */
export async function receiveLocation(
  meeting: Meeting,
  input: unknown,
): Promise<LiveTripPhase> {
  const phase = liveTripPhase(meeting.liveTrip)
  const sent = readLocationReport(input)
  const spot = meeting.proposals.find(
    (proposal) => proposal.id === meeting.trip?.proposalId,
  )
  if (phase !== "onTheWay" || !sent || !spot) return phase

  const report = capMeasuredAt(sent, new Date())

  // 받을지 말지는 저장소가 쓰는 순간에 판정한다(끝났는지, 더 나중에 잰 것인지).
  // 만날 곳에 닿았으면 그 쓰기가 도착으로 끝낸다 — 기기는 돌려받은 상태를 보고 올리기를 그만둔다.
  const recorded = await meetingStore.recordLocation(meeting.id, report, {
    reachesSpot: reachesSpot(report, spot.place),
  })
  if (recorded) return liveTripPhase(recorded)

  // 받지 않았다. 더 나중 것이 있거나, 약속을 읽은 뒤에 다른 데서 끝났다 — 끝난 것을 가는 중이라 답하지 않게 다시 읽는다.
  return liveTripPhase(await meetingStore.findLiveTrip(meeting.id))
}
