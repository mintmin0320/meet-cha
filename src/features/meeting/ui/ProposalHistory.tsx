import type { Proposal } from "../meeting"

import { proposalKindLabel } from "./proposalCopy"

type ProposalHistoryProps = {
  proposals: Proposal[]
  /** 보고 있는 사람의 자리. 같은 이력을 두 기기에서 각자 자기 기준으로 읽는다. */
  meId: string
}

/**
 * 주고받은 제안이 쌓인 이력. 오래된 것이 위, 방금 낸 것이 아래.
 * 수락·확정 개념은 아직 없다 — 지금은 오간 말을 그대로 보여 주는 데까지다.
 */
export function ProposalHistory({ proposals, meId }: ProposalHistoryProps) {
  if (proposals.length === 0) {
    return (
      <p className="text-sm text-neutral-500">
        아직 오간 제안이 없어요. 먼저 한 마디 던져 보세요.
      </p>
    )
  }

  return (
    <ol className="flex flex-col gap-2">
      {proposals.map((proposal) => {
        const mine = proposal.participantId === meId

        return (
          <li
            key={proposal.id}
            className={mine ? "flex flex-col items-end" : "flex flex-col items-start"}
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
            </span>
          </li>
        )
      })}
    </ol>
  )
}
