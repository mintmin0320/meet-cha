import Image from "next/image"

import { meetingInviteUrl } from "@/features/meeting/meeting"
import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { ShareButton } from "@/features/meeting/trip/ui/ShareButton"
import { AutoRefresh } from "@/shared/ui/AutoRefresh"

export default async function SharePage({
  params,
}: PageProps<"/m/[meetingId]/share">) {
  const { meetingId } = await params
  const { spot } = await readTravelerSeat(meetingId, ["share"])
  const draw = spot.gacha?.draw

  return (
    <main className="flex h-dvh w-full flex-col items-center gap-[8px] bg-white pt-[152px]">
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
        <p className="text-center text-xl font-bold leading-xl tracking-[-0.04px] text-ink">
          친구가 뽑았어요!
          <br />
          <span className="text-blue01">{draw.prize}</span>
        </p>
      ) : (
        <p className="text-center text-xl font-bold leading-xl tracking-[-0.04px] text-ink">
          뽑기를 공유할 준비가
          <br /> 모두 끝났어요!
        </p>
      )}
      <ShareButton inviteUrl={meetingInviteUrl(meetingId)} />
    </main>
  )
}
