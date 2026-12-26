import type { Coordinates } from "@/shared/location/coordinates"

import type { KakaoMap, KakaoMaps, KakaoOverlay } from "./kakaoMaps"
import { frameOf, isSameMarks, shouldReframe, type MapMark } from "./mapFrame"

/** 동네가 한눈에 들어오는 정도. 숫자가 클수록 넓게 보인다. */
const NEIGHBORHOOD_LEVEL = 4
/** 여러 곳을 비출 때 가장자리에 두는 여백(px). 표시가 지도 끝에 잘리지 않게 한다. */
const SPAN_PADDING = 48

const lookStyle: Record<MapMark["look"], string> = {
  dot: "h-[18px] w-[18px] rounded-full border-[3px] border-white bg-blue01 shadow-[0_0_0_1px_rgba(0,0,0,0.12),0_2px_6px_rgba(0,0,0,0.3)]",
  pin: "h-[24px] w-[24px] rotate-45 rounded-[50%_50%_0_50%] border-[3px] border-white bg-[#FF5A5A] shadow-[0_2px_6px_rgba(0,0,0,0.3)]",
}
/** 표시의 어디가 그 자리에 닿는가. 점은 한가운데, 핀은 아래 끝. */
const lookAnchor: Record<MapMark["look"], number> = { dot: 0.5, pin: 1.2 }

export type MapWidget = {
  /** 표시를 지도에 맞춰 올리고, 규칙에 따라 지도를 다시 맞춘다. 바뀐 게 없으면 아무 일도 하지 않는다. */
  show(marks: MapMark[]): void
  /** 사용자가 지도를 손으로 건드렸다 */
  touched(): void
  remove(): void
}

/**
 * 카카오 지도 한 장을 `container` 에 그린다. React 바깥의 위젯이다 —
 * 무엇을 어디에 올릴지는 `show` 로 받고, 어디를 비출지는 `mapFrame` 의 규칙을 따른다.
 */
export function createMapWidget(
  maps: KakaoMaps,
  container: HTMLElement,
  firstView: Coordinates,
): MapWidget {
  const toLatLng = ({ latitude, longitude }: Coordinates) =>
    new maps.LatLng(latitude, longitude)

  const map: KakaoMap = new maps.Map(container, {
    center: toLatLng(firstView),
    level: NEIGHBORHOOD_LEVEL,
  })
  const overlays = new Map<
    string,
    { overlay: KakaoOverlay; element: HTMLElement; look: MapMark["look"] }
  >()
  let shown: MapMark[] | null = null
  let movedByHand = false

  function place(marks: MapMark[]) {
    for (const [id, { overlay, look }] of overlays) {
      const kept = marks.find((mark) => mark.id === id)
      if (kept && kept.look === look) continue
      overlay.setMap(null)
      overlays.delete(id)
    }

    for (const mark of marks) {
      const position = toLatLng(mark.coordinates)
      const at = `${mark.coordinates.longitude},${mark.coordinates.latitude}`
      const existing = overlays.get(mark.id)
      if (existing) {
        existing.overlay.setPosition(position)
        existing.element.dataset.at = at
        continue
      }

      const element = document.createElement("div")
      element.className = lookStyle[mark.look]
      element.dataset.mapMark = mark.look
      element.dataset.at = at
      const overlay = new maps.CustomOverlay({
        position,
        content: element,
        yAnchor: lookAnchor[mark.look],
      })
      overlay.setMap(map)
      overlays.set(mark.id, { overlay, element, look: mark.look })
    }
  }

  function reframe(marks: MapMark[]) {
    const frame = frameOf(firstView, marks)
    if (frame.kind === "around") {
      map.setLevel(NEIGHBORHOOD_LEVEL)
      map.setCenter(toLatLng(frame.at))
      return
    }

    const bounds = new maps.LatLngBounds()
    for (const point of frame.points) bounds.extend(toLatLng(point))
    map.setBounds(
      bounds,
      SPAN_PADDING,
      SPAN_PADDING,
      SPAN_PADDING,
      SPAN_PADDING,
    )
  }

  return {
    show(marks) {
      if (shown !== null && isSameMarks(shown, marks)) return

      place(marks)
      if (shouldReframe(shown, marks, movedByHand)) {
        reframe(marks)
        // 다시 맞춘 지도는 손으로 옮기기 전의 지도다. 여기서부터 다시 따라간다.
        movedByHand = false
      }
      shown = marks
    },
    touched() {
      movedByHand = true
    },
    remove() {
      for (const { overlay } of overlays.values()) overlay.setMap(null)
      overlays.clear()
      container.replaceChildren()
    },
  }
}
