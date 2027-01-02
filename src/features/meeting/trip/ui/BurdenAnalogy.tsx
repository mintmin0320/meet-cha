"use client"

import { useState } from "react"

import { FlowTitle } from "@/shared/ui/FlowTitle"

import { formatElapsed } from "../../liveTrip/liveTrip"
import { fareAnalogy, timeAnalogy } from "../burdenAnalogy"

type BurdenAnalogyProps = {
  durationMinutes: number
  fareWon: number
}

/** 여정의 부담을 익숙한 것에 빗대어 보여 준다. 비용 기준과 시간 기준을 뒤집어 볼 수 있다. */
export function BurdenAnalogy({
  durationMinutes,
  fareWon,
}: BurdenAnalogyProps) {
  const [byTime, setByTime] = useState(false)

  return (
    <div className="px-[16px]">
      <FlowTitle>
        내 여정 {byTime ? "시간" : "비용"}은
        <br />
        <span className="text-blue01">
          {byTime
            ? `${formatElapsed(durationMinutes)}이면 ${timeAnalogy(durationMinutes)}`
            : `${fareWon.toLocaleString("ko-KR")}원이면 ${fareAnalogy(fareWon)}`}
        </span>{" "}
        {byTime ? "시간" : "값"}이에요!
      </FlowTitle>
      <button
        type="button"
        className="text-sm font-medium text-muted underline"
        onClick={() => setByTime((prev) => !prev)}
      >
        {byTime ? "비용" : "시간"} 기준으로도 궁금해요!
      </button>
    </div>
  )
}
