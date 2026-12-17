import type { Meeting, Place, Proposal } from "../meeting"

/**
 * 이동 부담(burden) — "누가 더 멀리 가나"를 재는 지표.
 * 경로 자체(route)와 다르다. 경로에서 판정에 쓰는 값만 남긴 것이다.
 */
export type Burden = {
  durationMinutes: number
}

/** 한 장소까지 가는 부담을 잰다. 못 재면 null. */
export type BurdenMeasurer = {
  measure(from: Place, to: Place): Promise<Burden | null>
}

export type BurdenVerdict =
  | {
      status: "unmeasured"
      /** 출발 지점이 덜 정해졌다 / 장소에 주소가 없다 / 재는 수단이 값을 못 냈다 */
      reason: "noDeparture" | "noAddress" | "noMeasure"
    }
  | {
      status: "measured"
      burdens: { participantId: string; burden: Burden }[]
      /** 더 멀리 가는 쪽. **이쪽이 뽑기에 조건을 건다.** 똑같으면 null. */
      fartherId: string | null
    }

/**
 * 더 멀리 가는 쪽을 가린다. 판정 규칙은 이 함수 하나에만 있다.
 * 지금 규칙: 소요 시간이 더 긴 쪽. 똑같으면 누구도 아니다.
 */
export function pickFarther(
  burdens: { participantId: string; burden: Burden }[],
): string | null {
  if (burdens.length < 2) return null

  const sorted = [...burdens].sort(
    (a, b) => b.burden.durationMinutes - a.burden.durationMinutes,
  )
  if (sorted[0].burden.durationMinutes === sorted[1].burden.durationMinutes)
    return null

  return sorted[0].participantId
}

/** 제안 하나를 두고 "이 장소면 누가 더 멀리 가나"를 판정한다. */
export async function judgeProposal(
  meeting: Meeting,
  proposal: Proposal,
  measurer: BurdenMeasurer,
): Promise<BurdenVerdict> {
  const departures = meeting.participants.map((participant) => ({
    participantId: participant.id,
    departure: participant.departure,
  }))
  if (
    departures.length < 2 ||
    departures.some(({ departure }) => !departure?.roadAddress)
  ) {
    return { status: "unmeasured", reason: "noDeparture" }
  }
  if (!proposal.place.roadAddress)
    return { status: "unmeasured", reason: "noAddress" }

  const burdens: { participantId: string; burden: Burden }[] = []
  for (const { participantId, departure } of departures) {
    const burden = await measurer.measure(departure!, proposal.place)
    if (!burden) return { status: "unmeasured", reason: "noMeasure" }
    burdens.push({ participantId, burden })
  }

  return { status: "measured", burdens, fartherId: pickFarther(burdens) }
}
