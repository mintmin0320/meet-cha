"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { CapsuleShape } from "@/shared/ui/CapsuleShape"

import type { CapsuleColor } from "../gacha"

import { capsuleLook } from "./capsuleLook"

type GachaWaitProps = {
  text: string
  /** 연출이 끝나면 넘어갈 주소 */
  nextHref: string
}

const WAIT_SECONDS = 3

/** 구르는 캡슐들. 자리와 크기는 화면에 대한 비율이라 작은 화면에서도 가장자리에 걸친다. */
const rolling: {
  color: CapsuleColor
  tilt: number
  place: string
  delay: string
}[] = [
  {
    color: "orange",
    tilt: -40,
    place: "left-[-4%] top-[30%] w-[min(54%,26dvh)]",
    delay: "0s",
  },
  {
    color: "mint",
    tilt: 27,
    place: "right-[-10%] top-[37%] w-[min(61%,29dvh)]",
    delay: "0.12s",
  },
  {
    color: "yellow",
    tilt: -17,
    place: "left-[-3%] top-[56%] w-[min(66%,31dvh)]",
    delay: "0.24s",
  },
  {
    color: "orange",
    tilt: 50,
    place: "right-[-8%] top-[71%] w-[min(54%,26dvh)]",
    delay: "0.36s",
  },
]

/** 화면이 하늘 파랑으로 차고 캡슐이 구른다. 잠깐 보여 주고 다음 화면으로 넘긴다. */
export function GachaWait({ text, nextHref }: GachaWaitProps) {
  const router = useRouter()

  useEffect(() => {
    // 뒤로 가기로 이 연출에 다시 갇히지 않게 기록을 갈아 끼운다.
    const timer = setTimeout(
      () => router.replace(nextHref),
      WAIT_SECONDS * 1000,
    )
    return () => clearTimeout(timer)
  }, [router, nextHref])

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-sky px-[24px] pt-[clamp(20px,7dvh,60px)]">
      <h1 className="whitespace-pre-line font-display text-[40px] leading-[1.25] text-capsule">
        {text}
      </h1>
      {rolling.map(({ color, tilt, place, delay }) => (
        <div
          key={place}
          aria-hidden
          className={`absolute ${place} animate-roll-in motion-reduce:animate-none`}
          style={{ animationDelay: delay }}
        >
          <svg
            viewBox="0 0 200 200"
            className="w-full animate-roll-sway motion-reduce:animate-none"
            style={{ animationDelay: delay }}
          >
            <CapsuleShape
              x={100}
              y={100}
              r={100}
              tilt={tilt}
              {...capsuleLook[color]}
            />
          </svg>
        </div>
      ))}
    </main>
  )
}
