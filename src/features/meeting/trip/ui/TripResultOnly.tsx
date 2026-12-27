import { cn } from "@/shared/lib/cn"
import { FlowTitle } from "@/shared/ui/FlowTitle"

import { capsuleCardTone } from "../../gacha/ui/capsuleCardTone"
import type { TripResultView } from "../trip"

/**
 * 자리가 없는 사람이 뽑힌 약속을 열었을 때 보는 화면. 결과만 읽는다 —
 * 누를 것이 없고, 한마디나 가는 길의 부담은 보이지 않는다.
 */
export function TripResultOnly({ capsule, prize }: TripResultView) {
  const tone = capsuleCardTone[capsule]

  return (
    <main className="flex h-dvh w-full flex-col bg-white px-[16px] pb-[10px] pt-[28px]">
      <FlowTitle>{"이 약속의 뽑기 결과예요"}</FlowTitle>
      <p className="mt-[12px] break-keep text-[16px] leading-l text-muted">
        자리가 다 찬 약속이라 결과만 볼 수 있어요.
      </p>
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
            {prize}
          </p>
        </div>
      </section>
    </main>
  )
}
