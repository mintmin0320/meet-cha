import Link from "next/link"

import type { BurdenVerdict } from "../burden"
import { gachaStage, type GachaStage } from "../../gacha/gacha"
import type { Proposal } from "../../meeting"

import { proposalKindLabel } from "./proposalCopy"

type ProposalHistoryProps = {
  meetingId: string
  proposals: Proposal[]
  /** 제안 id → 그 장소로 정했을 때의 부담 판정. */
  verdicts: Record<string, BurdenVerdict>
  /** 보고 있는 사람의 자리. 같은 이력을 두 기기에서 각자 자기 기준으로 읽는다. */
  meId: string
}

const unmeasuredCopy: Record<
  Extract<BurdenVerdict, { status: "unmeasured" }>["reason"],
  string
> = {
  noDeparture: "두 사람 다 출발 지점을 정하면 누가 더 멀리 가는지 잴 수 있어요",
  noAddress: "주소가 없는 장소라 잴 수 없어요",
  noMeasure: "아직 거리를 잴 수 없어요",
}

/** 뽑기로 가는 문에 적을 말. 내가 지금 할 일이 있으면 그걸, 없으면 상태를 적는다. */
function gachaLinkCopy(stage: GachaStage, iAmFarther: boolean): string {
  if (stage === "drawn") return "뽑기 결과 보기 →"
  if (stage === "needsPrize")
    return iAmFarther ? "뽑기에 조건 걸기 →" : "뽑기 보러 가기 →"
  return iAmFarther ? "뽑기 보러 가기 →" : "뽑으러 가기 →"
}

/** 판정을 보는 사람 기준의 한 줄로 옮긴다. */
function verdictCopy(verdict: BurdenVerdict, meId: string): string {
  if (verdict.status === "unmeasured") return unmeasuredCopy[verdict.reason]

  const minutes = verdict.burdens
    .map(
      ({ participantId, burden }) =>
        `${participantId === meId ? "나" : "상대"} ${burden.durationMinutes}분`,
    )
    .join(" · ")

  if (verdict.fartherId === null) return `둘이 똑같이 가요 (${minutes})`
  return `${verdict.fartherId === meId ? "내가" : "상대가"} 더 멀리 가요 (${minutes})`
}

/**
 * 주고받은 제안이 쌓인 이력. 오래된 것이 위, 방금 낸 것이 아래.
 * 수락·확정 개념은 없다 — 제안마다 "이 장소면 누가 더 멀리 가나"를 붙여 보여 준다.
 */
export function ProposalHistory({
  meetingId,
  proposals,
  verdicts,
  meId,
}: ProposalHistoryProps) {
  if (proposals.length === 0) {
    return (
      <p className="text-sm text-neutral-500">
        아직 오간 제안이 없어요. 먼저 한 마디 던져 보세요.
      </p>
    )
  }

  return (
    <ol className="flex flex-col gap-3">
      {proposals.map((proposal) => {
        const mine = proposal.participantId === meId
        const verdict = verdicts[proposal.id]

        return (
          <li
            key={proposal.id}
            className={
              mine
                ? "flex flex-col items-end gap-1"
                : "flex flex-col items-start gap-1"
            }
          >
            <span className="text-xs text-neutral-500">
              {mine ? "나" : "상대"} · {proposalKindLabel[proposal.kind]}
            </span>
            <span
              className={
                mine
                  ? "max-w-[85%] break-words rounded-2xl bg-neutral-900 px-4 py-2 text-sm text-white"
                  : "max-w-[85%] break-words rounded-2xl bg-neutral-100 px-4 py-2 text-sm"
              }
            >
              {proposal.place.label}
              {proposal.place.roadAddress && (
                <span className="block text-xs opacity-70">
                  {proposal.place.roadAddress}
                </span>
              )}
            </span>
            {verdict && (
              <span className="text-xs text-neutral-500">
                {verdictCopy(verdict, meId)}
              </span>
            )}
            {verdict?.status === "measured" && verdict.fartherId !== null && (
              <Link
                href={`/m/${meetingId}/gacha/${proposal.id}`}
                className="text-xs font-bold underline"
              >
                {gachaLinkCopy(
                  gachaStage(proposal.gacha),
                  verdict.fartherId === meId,
                )}
              </Link>
            )}
          </li>
        )
      })}
    </ol>
  )
}
