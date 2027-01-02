import type { CapsuleColor } from "../../gacha/gacha"
import { Capsule } from "../../gacha/ui/Capsule"
import { CapsulePile } from "../../trip/ui/CapsuleRow"
import { DrawForm } from "../../trip/ui/DrawForm"
import { PrizeRow, Receipt, ReceiptDivider } from "../../trip/ui/Receipt"
import { formatElapsed } from "../liveTrip"

import { ArrivalStamp } from "./ArrivalStamp"

type FriendArrivalProps = {
  meetingId: string
  /** 출발해서 도착하기까지 걸린 시간(분) */
  elapsedMinutes: number | null
  /** 뽑기 결과. 아직 안 뽑혔으면 null — 그때는 뽑기를 권한다 */
  draw: { capsule: CapsuleColor; prize: string } | null
}

/** 친구가 만날 곳에 닿은 뒤 링크를 가진 사람들이 보는 화면. */
export function FriendArrival({
  meetingId,
  elapsedMinutes,
  draw,
}: FriendArrivalProps) {
  return (
    <main
      data-live="arrived"
      className="flex min-h-dvh w-full flex-col overflow-hidden bg-blue01 pt-[clamp(20px,6dvh,56px)]"
    >
      <div className="px-[20px]">
        <Receipt>
          <div className="flex items-center justify-between gap-[12px]">
            <div>
              <h1 className="whitespace-pre-line text-2xl font-bold">
                {"친구가\n도착했어요"}
              </h1>
              {elapsedMinutes !== null && (
                <p
                  data-elapsed-minutes={elapsedMinutes}
                  className="text-sm text-muted"
                >
                  {elapsedMinutes < 1
                    ? "1분도 안 걸렸어요"
                    : `${formatElapsed(elapsedMinutes)} 걸렸어요`}
                </p>
              )}
            </div>
            <ArrivalStamp />
          </div>
          <ReceiptDivider />
          <PrizeRow prize={draw?.prize ?? null} />
          {draw && (
            <Capsule
              color={draw.capsule}
              className="mx-auto mt-[16px] w-[104px]"
            />
          )}
        </Receipt>
      </div>
      {!draw && (
        <>
          <p className="mt-[40px] break-keep px-[20px] text-center text-lg font-bold text-white">
            친구를 만나기 전에 뽑아 볼까요?
          </p>
          <CapsulePile>
            <DrawForm meetingId={meetingId} />
          </CapsulePile>
        </>
      )}
    </main>
  )
}
