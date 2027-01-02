import type { ReactNode } from "react"

import type { CapsuleColor } from "../../gacha/gacha"
import { Capsule } from "../../gacha/ui/Capsule"
import {
  Receipt,
  ReceiptDivider,
  ReceiptRow,
  ReceiptTitle,
} from "../../trip/ui/Receipt"
import { formatElapsed } from "../liveTrip"

import { ArrivalStamp } from "./ArrivalStamp"

type TravelerArrivalProps = {
  /** 고른 경로가 알려 준 시간(분)과 교통비 */
  route: { durationMinutes: number; fareWon: number } | null
  /** 출발해서 도착하기까지 걸린 시간(분) */
  elapsedMinutes: number | null
  /** 뽑기 결과. 아직 안 뽑혔으면 null */
  draw: { capsule: CapsuleColor; prize: string } | null
  /** 화면 맨 아래에 놓을 것 */
  children?: ReactNode
}

/**
 * 가는 사람이 만날 곳에 닿은 뒤 보는 화면. 예상과 실제 시간, 친구가 갚을 것이 적힌다.
 * 이때는 위치가 서버에 남아 있지 않다 — 거리도 점도 없다.
 */
export function TravelerArrival({
  route,
  elapsedMinutes,
  draw,
  children,
}: TravelerArrivalProps) {
  return (
    <main
      data-live="arrived"
      className="flex min-h-dvh w-full flex-col bg-blue01 px-[20px] pb-[10px] pt-[clamp(20px,6dvh,56px)]"
    >
      <Receipt>
        <ReceiptTitle caption="만날 곳에 도착했어요">고생 끝</ReceiptTitle>
        <ReceiptDivider />
        <dl>
          {route && (
            <ReceiptRow label="예상">
              {formatElapsed(route.durationMinutes)}
            </ReceiptRow>
          )}
          {elapsedMinutes !== null && (
            <ReceiptRow label="실제로 걸린 시간">
              <span data-elapsed-minutes={elapsedMinutes}>
                {formatElapsed(elapsedMinutes)}
              </span>
            </ReceiptRow>
          )}
          {route && (
            <ReceiptRow label="교통비">
              {route.fareWon.toLocaleString("ko-KR")}원
            </ReceiptRow>
          )}
        </dl>
        <ReceiptDivider />
        <p className="text-sm text-muted">친구가 갚을 것</p>
        {draw ? (
          <p
            data-drawn-prize
            className="break-keep text-2xl font-bold [overflow-wrap:anywhere]"
          >
            {draw.prize}
          </p>
        ) : (
          <p className="break-keep text-lg font-bold text-muted">
            친구가 아직 뽑지 않았어요
          </p>
        )}
        <div className="mt-[16px] flex items-center justify-between">
          {draw && <Capsule color={draw.capsule} className="w-[104px]" />}
          <div className="ml-auto">
            <ArrivalStamp />
          </div>
        </div>
      </Receipt>
      <div className="mt-auto pt-[24px]">{children}</div>
    </main>
  )
}
