import type { CapsuleColor } from "../gacha"

export type CardTone = CapsuleColor | "plain"

/** 캡슐 색마다의 카드 바탕과 머리글 색. 뽑기 결과를 보여 주는 카드들이 같이 쓴다. */
export const capsuleCardTone: Record<
  CardTone,
  { card: string; accent: string }
> = {
  mint: { card: "bg-[#DFF4F2]", accent: "text-[#5EC7B9]" },
  orange: { card: "bg-[#FDE6E1]", accent: "text-[#FC9A7B]" },
  yellow: { card: "bg-[#FDF2D5]", accent: "text-[#F8D169]" },
  plain: { card: "bg-[#E5EBFF]", accent: "text-blue01" },
}
