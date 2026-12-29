"use client"

import { useState } from "react"

import { cn } from "@/shared/lib/cn"
import type { Coordinates } from "@/shared/location/coordinates"
import type { MapMark } from "@/shared/map/mapFrame"
import { MapView } from "@/shared/map/MapView"

import {
  shownLiveSubject,
  type LiveMapSubject,
  type WhenTravelerMissing,
} from "../liveMapSubject"

type LiveTripMapProps = {
  /** 가는 사람의 지금 좌표. 모르거나(위치를 놓쳤다) 받지 못했으면(가려졌다) 없다 */
  traveler: Coordinates | null
  /** 만날 곳의 좌표 */
  spot: Coordinates
  /** 가는 사람의 점을 뭐라고 부르나 — 보는 사람에 따라 다르다 */
  travelerName: string
  whenTravelerMissing: WhenTravelerMissing
  /** 지도의 크기. 쓰는 화면이 정한다 */
  className?: string
}

const subjects: LiveMapSubject[] = ["traveler", "spot"]

/**
 * 가는 중의 지도. 가는 사람의 점과 만날 곳을 올리고, 하나를 가까이에서 비춘다 — 시작 화면과 같은 양식이다.
 * **위치를 직접 묻지 않는다.** 좌표는 받아서 그릴 뿐이라 받는 사람의 화면에 올려도 권한 창이 뜨지 않는다.
 * 지도를 못 불러오면 같은 크기의 빈 자리로 남는다 — 남은 거리와 상태는 지도 밖에 있다.
 */
export function LiveTripMap({
  traveler,
  spot,
  travelerName,
  whenTravelerMissing,
  className,
}: LiveTripMapProps) {
  const [ask, setAsk] = useState<{ subject: LiveMapSubject; round: number }>({
    subject: "traveler",
    round: 0,
  })

  const marks: MapMark[] = []
  if (traveler)
    marks.push({ id: "traveler", coordinates: traveler, look: "dot" })
  marks.push({ id: "spot", coordinates: spot, look: "pin" })

  const shown = shownLiveSubject(
    ask.subject,
    { traveler: traveler !== null, spot: true },
    whenTravelerMissing,
  )
  const names: Record<LiveMapSubject, string> = {
    traveler: travelerName,
    spot: "만날 곳",
  }

  return (
    <div
      className={cn("relative w-full overflow-hidden rounded-lg", className)}
    >
      <MapView
        firstView={spot}
        marks={marks}
        focus={{ id: shown, round: ask.round }}
        className="h-full w-full"
      />
      {traveler && (
        <div className="absolute right-[10px] top-[10px] z-10 flex overflow-hidden rounded-md bg-white shadow-[0_2px_6px_rgba(32,32,32,0.16)]">
          {subjects.map((subject) => (
            <button
              key={subject}
              type="button"
              aria-pressed={shown === subject}
              className={cn(
                "px-[10px] py-[6px] text-xs font-bold",
                shown === subject ? "bg-blue01 text-white" : "text-muted",
              )}
              onClick={() =>
                setAsk((before) => ({ subject, round: before.round + 1 }))
              }
            >
              {names[subject]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
