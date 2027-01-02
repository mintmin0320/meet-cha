import { CapsuleShape } from "@/shared/ui/CapsuleShape"

import type { CapsuleColor } from "../gacha"

import { capsuleLook } from "./capsuleLook"

type CapsuleProps = {
  color: CapsuleColor
  tilt?: number
  className?: string
}

/** 캡슐 하나. 꾸밈이라 읽어 주지 않는다. */
export function Capsule({ color, tilt = 10, className }: CapsuleProps) {
  return (
    <svg aria-hidden viewBox="0 0 200 200" className={className}>
      <CapsuleShape
        x={100}
        y={100}
        r={100}
        tilt={tilt}
        {...capsuleLook[color]}
      />
    </svg>
  )
}
