import { cn } from "@/shared/lib/cn"

import type { Route } from "../trip"

import { splitDuration, transportLabel, transportSymbol } from "./routeCopy"

type RouteCardProps = {
  route: Route
  isSelected: boolean
}

/** 경로 후보 한 줄 — 걸리는 시간을 가장 크게, 그 옆에 요금. */
export function RouteCard({ route, isSelected }: RouteCardProps) {
  const { hours, minutes } = splitDuration(route.durationMinutes)
  const Symbol = transportSymbol[route.transports[0]]

  return (
    <div
      className={cn(
        "flex items-center gap-[14px] rounded-2xl border-2 bg-white p-[16px]",
        isSelected ? "border-blue01" : "border-transparent",
      )}
    >
      <span className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-md bg-blue02 text-blue01">
        <Symbol size={22} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        {route.isBest && (
          <p className="text-sm font-semibold text-blue01">가장 빨라요</p>
        )}
        <p className="text-2xl font-bold text-ink">
          {hours !== 0 && (
            <>
              <span className="whitespace-nowrap">{hours}시간</span>{" "}
            </>
          )}
          <span className="whitespace-nowrap">{minutes}분</span>
        </p>
        <p className="break-keep text-sm text-muted">
          {route.transports.map((each) => transportLabel[each]).join(", ")} ·
          환승 {route.transferCount}회
        </p>
      </div>
      <p className="shrink-0 text-lg font-semibold text-ink">
        {route.fareWon.toLocaleString("ko-KR")}
        <span className="text-sm">원</span>
      </p>
    </div>
  )
}
