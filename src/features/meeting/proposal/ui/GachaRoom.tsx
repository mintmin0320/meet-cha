import Link from "next/link"

import { AutoRefresh } from "@/shared/ui/AutoRefresh"

import { judgeProposal } from "../burden"
import { burdenMeasurer } from "../burdenMeasurer"
import { gachaStage } from "../../gacha/gacha"
import type { Meeting, Participant, Proposal } from "../../meeting"
import { drawGacha } from "../../meetingActions"

import { GachaMachine } from "../../gacha/ui/GachaMachine"
import { GachaReveal } from "../../gacha/ui/GachaReveal"
import { PrizeForm } from "./PrizeForm"

type GachaRoomProps = {
  meeting: Meeting
  proposal: Proposal
  me: Participant
}

/**
 * 제안 하나에 붙은 뽑기 화면. 같은 주소를 두 사람이 각자 열고, 역할에 따라 다른 걸 본다 —
 * 더 멀리 가는 쪽은 조건을 걸고, 덜 가는 쪽은 뽑는다.
 */
export async function GachaRoom({ meeting, proposal, me }: GachaRoomProps) {
  const verdict = await judgeProposal(meeting, proposal, burdenMeasurer)
  const fartherId = verdict.status === "measured" ? verdict.fartherId : null
  const stage = gachaStage(proposal.gacha)
  const iAmFarther = fartherId === me.id

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 p-6">
      <AutoRefresh />
      <header className="flex flex-col gap-1">
        <Link href={`/m/${meeting.id}`} className="text-sm text-neutral-500">
          ← 약속으로 돌아가기
        </Link>
        <h1 className="font-title text-2xl">{proposal.place.label}</h1>
        <p className="text-sm text-neutral-500">
          {fartherId === null
            ? "이 장소는 뽑기를 열 수 없어요."
            : iAmFarther
              ? "여기로 정하면 내가 더 멀리 가요. 조건은 내가 걸어요."
              : "여기로 정하면 상대가 더 멀리 와요. 뽑는 건 나예요."}
        </p>
      </header>

      {fartherId === null && stage !== "drawn" ? (
        <p className="text-sm">
          누가 더 멀리 가는지 가려져야 뽑기를 열 수 있어요. 두 사람의 출발
          지점과 이 장소의 주소가 있어야 하고, 거리가 똑같으면 열리지 않아요.
        </p>
      ) : stage === "drawn" ? (
        <GachaReveal
          capsule={proposal.gacha!.draw!.capsule}
          prize={proposal.gacha!.draw!.prize}
          owedByMe={proposal.gacha!.draw!.drawnById === me.id}
        />
      ) : stage === "needsPrize" ? (
        <>
          {iAmFarther ? (
            <PrizeForm meetingId={meeting.id} proposalId={proposal.id} />
          ) : (
            <p className="text-sm">상대가 뽑기에 넣을 조건을 적고 있어요.</p>
          )}
          <GachaMachine />
        </>
      ) : (
        <>
          {iAmFarther ? (
            <p className="text-sm">
              조건을 넣었어요. 상대가 뽑기를 기다리는 중이에요.
            </p>
          ) : (
            <form action={drawGacha}>
              <input type="hidden" name="meetingId" value={meeting.id} />
              <input type="hidden" name="proposalId" value={proposal.id} />
              <button
                type="submit"
                className="w-full rounded-md bg-neutral-900 px-3 py-3 text-sm text-white"
              >
                뽑기
              </button>
            </form>
          )}
          <GachaMachine prizeLabel={proposal.gacha!.prize} />
        </>
      )}
    </main>
  )
}
