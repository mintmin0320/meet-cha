import type { ReactNode } from "react"

import { CapsuleShape } from "@/shared/ui/CapsuleShape"
import { CAPSULES } from "@/shared/ui/capsules"

/** 나란히 놓인 캡슐 셋. 안에 무엇이 들었는지는 말하지 않는다. */
export function CapsuleRow() {
  return (
    <div aria-hidden className="mt-[8px] flex gap-[14px]">
      {CAPSULES.map((capsule) => {
        const { x, y, r } = capsule
        return (
          <svg
            key={capsule.bottom}
            viewBox={`${x - r} ${y - r} ${r * 2} ${r * 2}`}
            className="w-[64px]"
          >
            <CapsuleShape {...capsule} />
          </svg>
        )
      })}
    </div>
  )
}

/** 캡슐 더미 위의 노란 버튼 — 노란 캡슐에 묻히지 않게 바탕색 테를 두른다. */
export const aboveCapsules = "w-full ring-[6px] ring-blue01"

/**
 * 영수증 아래에서 고개를 내미는 캡슐 더미와 그 위의 버튼. 캡슐은 남는 자리만큼만 보인다.
 * 버튼을 화면에 띄우지 않는다 — 짧은 화면에서 영수증의 한마디를 가린다.
 */
export function CapsulePile({ children }: { children: ReactNode }) {
  return (
    <div className="relative mt-[28px] flex min-h-[112px] flex-1 flex-col justify-end overflow-hidden px-[20px] pb-[10px]">
      <svg
        aria-hidden
        viewBox="90 140 850 780"
        className="pointer-events-none absolute left-1/2 top-[max(0px,calc(100%-250px))] w-[max(125%,480px)] -translate-x-1/2"
      >
        {CAPSULES.map((capsule) => (
          <CapsuleShape key={capsule.bottom} {...capsule} />
        ))}
      </svg>
      <div className="relative">{children}</div>
    </div>
  )
}
