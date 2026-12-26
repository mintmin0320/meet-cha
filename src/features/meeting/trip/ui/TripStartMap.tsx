import type { Coordinates } from "@/shared/location/coordinates"
import { MapView } from "@/shared/map/MapView"

/** 지도가 처음 비추는 곳 — 서울시청. 내 위치를 알기 전에는 여기를 비춘다. */
const FIRST_VIEW: Coordinates = { longitude: 126.978, latitude: 37.5665 }

/** 시작 화면의 지도. 제목과 입력 칸 사이에 띠로 놓인다. 낮은 화면에서는 입력 칸에 자리를 내준다. */
export function TripStartMap() {
  return (
    <MapView
      center={FIRST_VIEW}
      className="h-[min(200px,24dvh)] w-full overflow-hidden rounded-lg"
    />
  )
}
