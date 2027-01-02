import { CAPSULES } from "@/shared/ui/capsules"

import type { CapsuleColor } from "../gacha"

const [yellow, orange, mint] = CAPSULES

/** 캡슐 화면에서 쓰는 색. `seam` 은 위아래 반쪽이 맞물리는 띠다. */
export const capsuleLook: Record<
  CapsuleColor,
  { top: string; bottom: string; seam: string }
> = {
  yellow: { top: yellow.top, bottom: yellow.bottom, seam: "#EBC453" },
  orange: { top: orange.top, bottom: orange.bottom, seam: "#F78D6D" },
  mint: { top: mint.top, bottom: mint.bottom, seam: "#5DCBBA" },
}
