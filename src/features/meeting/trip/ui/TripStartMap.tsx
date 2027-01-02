import { cn } from "@/shared/lib/cn"
import type { Coordinates } from "@/shared/location/coordinates"
import { useLocation } from "@/shared/location/useLocation"
import type { MapMark } from "@/shared/map/mapFrame"
import { MapView } from "@/shared/map/MapView"

import { shownSubject, type MapSubject } from "../mapSubject"

/** 지도가 처음 비추는 곳 — 서울시청. 내 위치도 만날 곳도 모를 때 여기를 비춘다. */
const FIRST_VIEW: Coordinates = { longitude: 126.978, latitude: 37.5665 }

const subjectCopy: Record<MapSubject, { name: string; question: string }> = {
  me: { name: "내 위치", question: "현재 위치가 맞나요?" },
  spot: { name: "만날 곳", question: "만날 곳이 맞나요?" },
}
const subjects: MapSubject[] = ["me", "spot"]

/** 지도에 보여 달라고 한 것. `round` 는 보여 달라고 할 때마다 바뀐다 — 같은 것을 다시 골라도 지도가 돌아간다. */
export type MapAsk = { subject: MapSubject; round: number }

type TripStartMapProps = {
  /** 만날 곳의 좌표. 아직 안 정했거나 좌표를 못 찾았으면 없다 */
  spot: Coordinates | null
  ask: MapAsk
  onAsk: (subject: MapSubject) => void
}

/**
 * 시작 화면의 지도. 고른 자리가 맞는지 눈으로 확인하는 자리다 —
 * 내 위치와 만날 곳을 한꺼번에 넓게 보여 주지 않고, 하나씩 가까이에서 보여 준다.
 * 내 위치는 따로 추적하지 않는다. 위치 저장소를 구독할 뿐이다.
 */
export function TripStartMap({ spot, ask, onAsk }: TripStartMapProps) {
  const location = useLocation()
  const me = location.permission === "granted" ? location.fix.coordinates : null

  const marks: MapMark[] = []
  if (me) marks.push({ id: "me", coordinates: me, look: "dot" })
  if (spot) marks.push({ id: "spot", coordinates: spot, look: "pin" })

  const shown = shownSubject(ask.subject, spot !== null)
  /** 보여 주려는 것이 지금 지도에 있는가. 위치를 아직 모르거나 놓쳤으면 없다 */
  const onMap = shown === "me" ? me !== null : spot !== null

  return (
    // 낮은 화면에서는 입력 칸에 자리를 내준다.
    <div className="relative h-[min(200px,24dvh)] w-full overflow-hidden rounded-2xl">
      <MapView
        firstView={FIRST_VIEW}
        marks={marks}
        focus={{ id: shown, round: ask.round }}
        className="h-full w-full"
      />
      {onMap && (
        <p className="pointer-events-none absolute left-[10px] top-[10px] z-10 rounded-md bg-white px-[10px] py-[6px] text-sm font-bold text-ink shadow-[0_2px_6px_rgba(32,32,32,0.16)]">
          {subjectCopy[shown].question}
        </p>
      )}
      {me && spot && (
        <div className="absolute right-[10px] top-[10px] z-10 flex overflow-hidden rounded-md bg-white shadow-[0_2px_6px_rgba(32,32,32,0.16)]">
          {subjects.map((subject) => (
            <button
              key={subject}
              type="button"
              aria-pressed={shown === subject}
              className={cn(
                "px-[10px] py-[6px] text-sm font-bold",
                shown === subject ? "bg-blue01 text-white" : "text-muted",
              )}
              onClick={() => onAsk(subject)}
            >
              {subjectCopy[subject].name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
