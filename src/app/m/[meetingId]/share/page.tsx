import { redirect } from "next/navigation"

import {
  formatElapsed,
  liveTripPath,
  liveTripPhase,
} from "@/features/meeting/liveTrip/liveTrip"
import { DepartButton } from "@/features/meeting/liveTrip/ui/DepartButton"
import { ReportTicketHandover } from "@/features/meeting/liveTrip/ui/ReportTicketHandover"
import { meetingInviteUrl, myLinkUrl } from "@/features/meeting/meeting"
import { readSeatToken } from "@/features/meeting/participantSession"
import { inviteMessage, readInvite } from "@/features/meeting/trip/invite"
import { selectedRoute } from "@/features/meeting/trip/trip"
import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { CapsuleRow } from "@/features/meeting/trip/ui/CapsuleRow"
import { MyLinkButton } from "@/features/meeting/trip/ui/MyLinkButton"
import {
  Receipt,
  ReceiptDivider,
  ReceiptNote,
  ReceiptRow,
} from "@/features/meeting/trip/ui/Receipt"
import { ShareButton } from "@/features/meeting/trip/ui/ShareButton"
import { AutoRefresh } from "@/shared/ui/AutoRefresh"
import { StartLink } from "@/shared/ui/StartLink"

export default async function SharePage({
  params,
}: PageProps<"/m/[meetingId]/share">) {
  const { meetingId } = await params
  const [{ meeting, trip, spot }, token] = await Promise.all([
    readTravelerSeat(meetingId, ["share"]),
    readSeatToken(meetingId),
  ])
  const draw = spot.gacha?.draw
  const invite = readInvite(meeting)
  const route = selectedRoute(trip)

  // 가는 중이거나 도착했으면 그 화면이 제자리다.
  const phase = liveTripPhase(meeting.liveTrip)
  if (phase === "onTheWay" || phase === "arrived")
    redirect(liveTripPath(meetingId))

  return (
    // 버튼을 화면에 띄우지 않고 글 아래에 둔다 — 짧은 화면에서 「지금 출발해요」가 글자 단추를 덮으면 잘못 눌러 출발한다.
    <main className="flex min-h-dvh w-full flex-col bg-blue01 px-[20px] pb-[10px] pt-[clamp(16px,calc(12dvh-52px),56px)] text-white">
      {/* 친구가 뽑으면 새로 고치지 않아도 결과가 보인다. */}
      <AutoRefresh />
      <h1 className="mb-[16px] whitespace-pre-line text-2xl font-bold">
        {draw ? "친구가 뽑았어요!" : "영수증을 보낼\n준비가 됐어요"}
      </h1>
      <Receipt>
        {route && (
          <dl>
            <ReceiptRow label="고생">
              <span className="whitespace-nowrap">
                {formatElapsed(route.durationMinutes)} ·
              </span>{" "}
              <span className="whitespace-nowrap">
                {route.fareWon.toLocaleString("ko-KR")}원
              </span>
            </ReceiptRow>
          </dl>
        )}
        <ReceiptDivider />
        {draw ? (
          <ReceiptNote label="갚을 것">
            <span data-drawn-prize>{draw.prize}</span>
          </ReceiptNote>
        ) : (
          <div>
            <p className="text-sm text-muted">갚을 것, 셋 중 하나</p>
            <CapsuleRow />
          </div>
        )}
        {trip.note && (
          <>
            <ReceiptDivider />
            <ReceiptNote label="한마디">{trip.note}</ReceiptNote>
          </>
        )}
      </Receipt>
      <div className="mt-[8px] flex flex-wrap items-center justify-center gap-x-[16px]">
        {token && <MyLinkButton myLink={myLinkUrl(meetingId, token)} />}
        <StartLink className="flex min-h-[44px] items-center text-mist" />
      </div>
      <div className="mt-auto flex flex-col gap-[12px] pt-[16px]">
        {phase === "before" ? (
          <DepartButton meetingId={meetingId} />
        ) : (
          <>
            <ReportTicketHandover meetingId={meetingId} onTheWay={false} />
            <p role="status" className="text-center text-mist">
              공유가 끝났어요
            </p>
          </>
        )}
        <ShareButton
          inviteUrl={meetingInviteUrl(meetingId)}
          message={invite ? inviteMessage(invite) : ""}
        />
      </div>
    </main>
  )
}
