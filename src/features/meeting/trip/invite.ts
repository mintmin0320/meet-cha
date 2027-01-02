import { formatElapsed } from "../liveTrip/liveTrip"
import type { Meeting } from "../meeting"

import { selectedRoute, tripStep } from "./trip"

/**
 * 친구에게 보내는 초대에 실리는 것 **전부**다. 미리보기는 링크를 열지 않은 사람에게도 보이고
 * 메신저에 오래 남는다 — 출발 지점, 만날 곳, 걸린 조건, 뽑기 결과는 싣지 않는다.
 */
export type Invite = {
  durationMinutes: number
  fareWon: number
  transferCount: number
  note: string
}

/** 보낼 준비를 마친 약속의 초대. 아직이면 null — 그때는 밋챠의 기본 미리보기가 나간다. */
export function readInvite(meeting: Meeting | null): Invite | null {
  const trip = meeting?.trip
  const spot = meeting?.proposals.find(
    (proposal) => proposal.id === trip?.proposalId,
  )
  if (!trip || !spot || tripStep(trip, spot.gacha) !== "share") return null

  const route = selectedRoute(trip)
  if (!route || !trip.note) return null

  return {
    durationMinutes: route.durationMinutes,
    fareWon: route.fareWon,
    transferCount: route.transferCount,
    note: trip.note,
  }
}

/** 미리보기의 제목과 설명. 받는 사람에게 하는 말이다. */
export function invitePreview(invite: Invite) {
  return {
    title: `친구가 ${formatElapsed(invite.durationMinutes)} 걸려서 와요`,
    description: "열어 보고 뽑기로 갚아 주세요",
  }
}

/** 링크와 같이 가는 말. 가는 사람이 직접 하는 말이라 적어 둔 한마디로 시작한다. */
export function inviteMessage(invite: Invite): string {
  const time = formatElapsed(invite.durationMinutes)
  const burden =
    invite.transferCount > 0
      ? `${time}, 환승 ${invite.transferCount}번 하고 갈 거야`
      : `${time} 걸려서 갈 거야`
  return `${invite.note}\n${burden}`
}
