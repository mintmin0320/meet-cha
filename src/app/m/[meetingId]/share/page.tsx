import Image from "next/image"
import { redirect } from "next/navigation"

import {
  liveTripPath,
  liveTripPhase,
} from "@/features/meeting/liveTrip/liveTrip"
import { DepartButton } from "@/features/meeting/liveTrip/ui/DepartButton"
import { ReportTicketHandover } from "@/features/meeting/liveTrip/ui/ReportTicketHandover"
import { meetingInviteUrl, myLinkUrl } from "@/features/meeting/meeting"
import { readSeatToken } from "@/features/meeting/participantSession"
import { inviteMessage, readInvite } from "@/features/meeting/trip/invite"
import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { MyLinkButton } from "@/features/meeting/trip/ui/MyLinkButton"
import { ShareButton } from "@/features/meeting/trip/ui/ShareButton"
import { AutoRefresh } from "@/shared/ui/AutoRefresh"
import { StartLink } from "@/shared/ui/StartLink"

export default async function SharePage({
  params,
}: PageProps<"/m/[meetingId]/share">) {
  const { meetingId } = await params
  const [{ meeting, spot }, token] = await Promise.all([
    readTravelerSeat(meetingId, ["share"]),
    readSeatToken(meetingId),
  ])
  const draw = spot.gacha?.draw
  const invite = readInvite(meeting)

  // 가는 중이거나 도착했으면 그 화면이 제자리다.
  const phase = liveTripPhase(meeting.liveTrip)
  if (phase === "onTheWay" || phase === "arrived")
    redirect(liveTripPath(meetingId))

  return (
    // 짧은 화면에서는 위를 줄인다 — 아래에 붙은 「지금 출발해요」가 위의 글자 단추를 덮으면 잘못 눌러 출발한다.
    <main className="flex h-dvh w-full flex-col items-center gap-[8px] bg-white pt-[clamp(40px,calc(100dvh-530px),152px)]">
      {/* 친구가 뽑으면 새로 고치지 않아도 결과가 보인다. */}
      <AutoRefresh />
      <Image
        src="/gacha/machine-landing.svg"
        width={208}
        height={208}
        alt=""
        priority
      />
      {draw ? (
        <p className="text-center text-lg font-bold leading-xl tracking-[-0.04px] text-ink">
          친구가 뽑았어요!
          <br />
          <span className="text-blue01">{draw.prize}</span>
        </p>
      ) : (
        <p className="text-center text-lg font-bold leading-xl tracking-[-0.04px] text-ink">
          뽑기를 공유할 준비가
          <br /> 모두 끝났어요!
        </p>
      )}
      {phase === "before" ? (
        <DepartButton meetingId={meetingId} />
      ) : (
        <>
          <ReportTicketHandover meetingId={meetingId} onTheWay={false} />
          <p role="status" className="text-base leading-l text-muted">
            공유가 끝났어요
          </p>
        </>
      )}
      {token && <MyLinkButton myLink={myLinkUrl(meetingId, token)} />}
      <StartLink />
      <ShareButton
        inviteUrl={meetingInviteUrl(meetingId)}
        message={invite ? inviteMessage(invite) : ""}
      />
    </main>
  )
}
