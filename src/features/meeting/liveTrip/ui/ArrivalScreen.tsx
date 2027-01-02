import type { ReactNode } from "react"

import { cn } from "@/shared/lib/cn"
import { FlowTitle } from "@/shared/ui/FlowTitle"

import type { CapsuleColor } from "../../gacha/gacha"
import { capsuleCardTone } from "../../gacha/ui/capsuleCardTone"
import { formatElapsed } from "../liveTrip"

type ArrivalScreenProps = {
  title: ReactNode
  /** 출발해서 도착하기까지 걸린 시간(분) */
  elapsedMinutes: number | null
  /** 뽑기 결과. 아직 안 뽑혔으면 null — 그때는 `children` 이 그 자리에 놓인다 */
  draw: { capsule: CapsuleColor; prize: string } | null
  /** 아직 안 뽑혔을 때 결과 대신 보여 줄 것. 받는 사람에게는 뽑기를 권하고, 가는 사람에게는 안 뽑혔다고 알린다 */
  children?: ReactNode
  /** 뽑혔든 아니든 화면 맨 아래에 놓을 것 */
  footer?: ReactNode
}

/**
 * 가는 사람이 만날 곳에 닿은 뒤 가는 사람과 링크를 가진 사람들이 보는 화면. 걸린 시간과 뽑기 결과가 뜬다.
 * 이때는 위치가 서버에 남아 있지 않다 — 거리도 점도 없다.
 */
export function ArrivalScreen({
  title,
  elapsedMinutes,
  draw,
  children,
  footer,
}: ArrivalScreenProps) {
  const tone = draw && capsuleCardTone[draw.capsule]

  return (
    <main
      data-live="arrived"
      className="flex h-dvh w-full flex-col bg-white px-[16px] pb-[10px] pt-[28px]"
    >
      <FlowTitle>{title}</FlowTitle>
      {elapsedMinutes !== null && (
        <p className="mt-[12px] text-[16px] leading-l text-ink">
          걸린 시간{" "}
          <span
            data-elapsed-minutes={elapsedMinutes}
            className="font-title text-[32px] font-bold text-blue01"
          >
            {formatElapsed(elapsedMinutes)}
          </span>
        </p>
      )}
      {draw && tone ? (
        <section
          className={cn(
            "mt-[32px] flex min-h-[214px] w-full flex-col items-center gap-[16px] rounded-[20px] px-[32px] py-[24px]",
            tone.card,
          )}
        >
          <p className={cn("font-bold tracking-[-0.32px]", tone.accent)}>
            🎊 뽑기 결과 🎊
          </p>
          <div className="flex flex-1 items-center justify-center">
            <p className="break-words text-center font-title text-2xl font-bold leading-xl tracking-[-0.48px] text-ink">
              {draw.prize}
            </p>
          </div>
        </section>
      ) : (
        children
      )}
      {footer}
    </main>
  )
}
