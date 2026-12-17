import { cn } from "@/shared/lib/cn"

import type { Route } from "../trip"

import { splitDuration, transportBadgeStyle, transportLabel } from "./routeCopy"

type RouteCardProps = {
  route: Route
  isSelected: boolean
}

/** 경로 후보 한 장 — 걸리는 시간, 요금, 교통수단, 환승 횟수. */
export function RouteCard({ route, isSelected }: RouteCardProps) {
  const { hours, minutes } = splitDuration(route.durationMinutes)

  return (
    <div
      className={cn("rounded-[10px] border px-[20px] py-[24px]", {
        "border-[#D0DAFE] bg-[#F5F7FF]": isSelected,
        "border-[#E8E8E8] bg-white": !isSelected,
      })}
    >
      {route.isBest && (
        <span className="leading-l tracking-[-0.07px] text-blue01">최적👍</span>
      )}
      <div className="mt-[12px] flex justify-between text-lg font-bold leading-l tracking-[-0.13px] text-black">
        <div className="flex gap-[3px]">
          {hours !== 0 && (
            <>
              <span className="text-[26px]">{hours}</span>
              <span>시간</span>
            </>
          )}
          <span className="text-[26px]">{minutes}</span>분
        </div>
        <div>
          <span className="text-2xl">
            {route.fareWon.toLocaleString("ko-KR")}
          </span>
          원
        </div>
      </div>
      <div className="mt-[16px] flex justify-between leading-l tracking-[-0.07px]">
        <div className="flex gap-[8px]">
          {route.transports.map((transport) => (
            <span
              key={transport}
              className={cn(
                transportBadgeStyle(transport),
                "rounded-lg px-[8px] py-[4px] text-sm font-bold",
              )}
            >
              {transportLabel[transport]}
            </span>
          ))}
        </div>
        <div className="text-sm font-medium text-muted">
          <span className="text-base">환승 </span>
          {route.transferCount}회
        </div>
      </div>
    </div>
  )
}
