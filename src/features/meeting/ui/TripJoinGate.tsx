import Image from "next/image"

import { Button, pinnedToBottom } from "@/shared/ui/Button"

import { joinMeeting } from "../meetingActions"

type TripJoinGateProps = {
  meetingId: string
}

/**
 * 뽑기 링크를 처음 연 사람이 닿는 문. **눌러야 자리가 배정된다** —
 * 링크를 여는 것만으로 자리를 주면 메신저 미리보기 수집기가 먼저 자리를 먹는다.
 */
export function TripJoinGate({ meetingId }: TripJoinGateProps) {
  return (
    <main className="flex h-dvh w-full flex-col items-center gap-[8px] bg-white pt-[152px]">
      <Image
        src="/gacha/machine-landing.svg"
        width={208}
        height={208}
        alt=""
        priority
      />
      <p className="text-center text-xl font-bold leading-xl tracking-[-0.04px] text-ink">
        친구가 뽑기를 보냈어요!
        <br /> 뭐가 나올지 뽑아 볼까요?
      </p>
      <form action={joinMeeting}>
        <input type="hidden" name="meetingId" value={meetingId} />
        <Button type="submit" theme="blue" className={pinnedToBottom}>
          뽑으러 가기
        </Button>
      </form>
    </main>
  )
}
