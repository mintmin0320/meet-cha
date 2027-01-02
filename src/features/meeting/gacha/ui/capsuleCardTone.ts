import type { CapsuleColor } from "../gacha"

export type CardTone = CapsuleColor | "plain"

/** 캡슐 색마다의 카드 바탕과 머리글 색. 뽑기 결과를 보여 주는 카드들이 같이 쓴다. */
export const capsuleCardTone: Record<
  CardTone,
  { card: string; accent: string }
> = {
  mint: { card: "bg-mint02", accent: "text-mint01" },
  orange: { card: "bg-orange02", accent: "text-orange01" },
  yellow: { card: "bg-yellow02", accent: "text-yellow01" },
  plain: { card: "bg-blue02", accent: "text-blue01" },
}
