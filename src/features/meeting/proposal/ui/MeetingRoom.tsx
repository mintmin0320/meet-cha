import { judgeProposal, type BurdenVerdict } from "../burden"
import { AutoRefresh } from "@/shared/ui/AutoRefresh"

import { BURDEN_IS_PROVISIONAL, burdenMeasurer } from "../burdenMeasurer"
import {
  MEETING_CAPACITY,
  meetingInviteUrl,
  type Meeting,
  type Participant,
} from "../../meeting"

import { DepartureForm } from "./DepartureForm"
import { ProposalForm } from "./ProposalForm"
import { ProposalHistory } from "./ProposalHistory"

type MeetingRoomProps = {
  meeting: Meeting
  me: Participant
}

const roleLabel: Record<Participant["role"], string> = {
  host: "약속을 만든 사람",
  guest: "초대받아 들어온 사람",
}

/**
 * 약속 화면. 혼자인 동안은 초대 링크만, 둘이 모이면 제안을 주고받는다.
 * 출발 지점은 언제든 정할 수 있고, 제안마다 "누가 더 멀리 가나"가 붙는다.
 */
export async function MeetingRoom({ meeting, me }: MeetingRoomProps) {
  const inviteUrl = meetingInviteUrl(meeting.id)
  const waitingForOther = meeting.participants.length < MEETING_CAPACITY
  const other = meeting.participants.find(
    (participant) => participant.id !== me.id,
  )

  const verdicts: Record<string, BurdenVerdict> = {}
  for (const proposal of meeting.proposals) {
    verdicts[proposal.id] = await judgeProposal(
      meeting,
      proposal,
      burdenMeasurer,
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <AutoRefresh />
      <header className="flex flex-col gap-1">
        <h1 className="font-title text-2xl">약속 {meeting.id}</h1>
        <p className="text-sm text-neutral-500">
          나는{" "}
          <strong className="text-neutral-900">{roleLabel[me.role]}</strong> ·{" "}
          {meeting.participants.length}/{MEETING_CAPACITY}명
        </p>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold">내 출발 지점</h2>
        <p className="text-sm">
          {me.departure ? me.departure.label : "아직 정하지 않았어요."}
        </p>
        <DepartureForm
          meetingId={meeting.id}
          hasDeparture={me.departure !== null}
        />
        {other && (
          <p className="text-xs text-neutral-500">
            {/* 상대의 출발 지점은 보여 주지 않는다. 정했는지만 알린다. */}
            {other.departure
              ? "상대도 출발 지점을 정했어요."
              : "상대는 아직 출발 지점을 정하지 않았어요."}
          </p>
        )}
      </section>

      {waitingForOther ? (
        <section className="flex flex-col gap-2">
          <p className="text-sm">
            상대에게 이 링크를 보내면 같은 약속으로 들어온다.
          </p>
          <p className="break-all rounded-md bg-neutral-100 p-3 font-mono text-sm">
            {inviteUrl}
          </p>
        </section>
      ) : (
        <section className="flex flex-col gap-4">
          {BURDEN_IS_PROVISIONAL && (
            <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">
              소요 시간은 아직 임시 계산이에요. 실제 거리와 달라요.
            </p>
          )}
          <ProposalHistory
            meetingId={meeting.id}
            proposals={meeting.proposals}
            verdicts={verdicts}
            meId={me.id}
          />
          <ProposalForm meetingId={meeting.id} />
        </section>
      )}
    </main>
  )
}
