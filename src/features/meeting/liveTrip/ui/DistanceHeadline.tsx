import type { ReactNode } from "react"

import { splitDistance } from "../liveTrip"

type DistanceHeadlineProps = {
  /** 누가 무엇을 하는 중인지 한 줄 */
  title: string
  /** 만날 곳까지 남은 직선 거리(m). 아직 모르면 null */
  meters: number | null
  /** 거리를 모를 때 숫자 자리에 놓는 말 */
  unknown: string
  /** 숫자 아래의 설명 */
  children?: ReactNode
}

/** 파란 바탕 위에 남은 거리를 가장 크게 적는다. 가는 사람과 기다리는 사람의 화면이 같이 쓴다. */
export function DistanceHeadline({
  title,
  meters,
  unknown,
  children,
}: DistanceHeadlineProps) {
  const distance = meters === null ? null : splitDistance(meters)

  return (
    <div>
      <h1 className="font-bold text-glow">{title}</h1>
      {distance ? (
        <p
          role="status"
          data-remaining-meters={Math.round(meters!)}
          className="whitespace-nowrap font-bold leading-[1.1] text-white"
        >
          <span className="text-[84px] tracking-tighter048">
            {distance.value}
          </span>{" "}
          <span className="text-[38px]">{distance.unit}</span>
        </p>
      ) : (
        <p
          role="status"
          className="my-[8px] break-keep text-2xl font-bold text-white"
        >
          {unknown}
        </p>
      )}
      <div className="break-keep text-mist [overflow-wrap:anywhere]">
        {children}
      </div>
    </div>
  )
}
