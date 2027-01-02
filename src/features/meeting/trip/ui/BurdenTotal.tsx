"use client"

import { useState } from "react"

import { fareAnalogy, timeAnalogy } from "../burdenAnalogy"

type BurdenTotalProps = {
  durationMinutes: number
  fareWon: number
}

/** 영수증의 합계. 숫자 대신 익숙한 것에 빗댄다. 비용과 시간을 바꿔 볼 수 있다. */
export function BurdenTotal({ durationMinutes, fareWon }: BurdenTotalProps) {
  const [byTime, setByTime] = useState(false)

  return (
    <div>
      <div className="flex items-baseline justify-between gap-[16px]">
        <p className="shrink-0 font-bold">합계</p>
        <p className="break-keep text-right text-2xl font-bold">
          {byTime
            ? `${timeAnalogy(durationMinutes)} 시간`
            : `${fareAnalogy(fareWon)} 값`}
        </p>
      </div>
      <button
        type="button"
        className="-mb-[10px] ml-auto block min-h-[44px] text-sm text-muted underline underline-offset-4"
        onClick={() => setByTime((prev) => !prev)}
      >
        {byTime ? "비용으로 보기" : "시간으로 보기"}
      </button>
    </div>
  )
}
