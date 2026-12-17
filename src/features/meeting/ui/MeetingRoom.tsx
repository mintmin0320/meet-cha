import { MEETING_CAPACITY, meetingInviteUrl, type Meeting, type Participant } from "../meeting"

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
 * 부담 판정(#29)이 이 이력 위에 얹힌다.
 */
export function MeetingRoom({ meeting, me }: MeetingRoomProps) {
  const inviteUrl = meetingInviteUrl(meeting.id)
  const waitingForOther = meeting.participants.length < MEETING_CAPACITY

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-title text-2xl">약속 {meeting.id}</h1>
        <p className="text-sm text-neutral-500">
          나는 <strong className="text-neutral-900">{roleLabel[me.role]}</strong> ·{" "}
          {meeting.participants.length}/{MEETING_CAPACITY}명
        </p>
      </header>

      {waitingForOther ? (
        <section className="flex flex-col gap-2">
          <p className="text-sm">상대에게 이 링크를 보내면 같은 약속으로 들어온다.</p>
          <p className="break-all rounded-md bg-neutral-100 p-3 font-mono text-sm">
            {inviteUrl}
          </p>
        </section>
      ) : (
        <section className="flex flex-col gap-4">
          <ProposalHistory proposals={meeting.proposals} meId={me.id} />
          <ProposalForm meetingId={meeting.id} />
        </section>
      )}
    </main>
  )
}
