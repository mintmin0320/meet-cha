import type { Coordinates } from "@/shared/location/coordinates"
import { useLocation } from "@/shared/location/useLocation"
import type { MapMark } from "@/shared/map/mapFrame"
import { MapView } from "@/shared/map/MapView"

/** 지도가 처음 비추는 곳 — 서울시청. 내 위치도 만날 곳도 모를 때 여기를 비춘다. */
const FIRST_VIEW: Coordinates = { longitude: 126.978, latitude: 37.5665 }

type TripStartMapProps = {
  /** 만날 곳의 좌표. 아직 안 정했거나 좌표를 못 찾았으면 없다 */
  spot: Coordinates | null
}

/**
 * 시작 화면의 지도. 제목과 입력 칸 사이에 띠로 놓인다. 낮은 화면에서는 입력 칸에 자리를 내준다.
 * 내 위치는 따로 추적하지 않는다 — 위치 저장소를 구독할 뿐이다.
 */
export function TripStartMap({ spot }: TripStartMapProps) {
  const location = useLocation()

  const marks: MapMark[] = []
  if (location.permission === "granted")
    marks.push({ id: "me", coordinates: location.fix.coordinates, look: "dot" })
  if (spot) marks.push({ id: "spot", coordinates: spot, look: "pin" })

  return (
    <MapView
      firstView={FIRST_VIEW}
      marks={marks}
      className="h-[min(200px,24dvh)] w-full overflow-hidden rounded-lg"
    />
  )
}
