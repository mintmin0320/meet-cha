import type { Coordinates } from "@/shared/location/coordinates"

import type { KakaoMap, KakaoMaps, KakaoOverlay } from "./kakaoMaps"
import {
  focusPoint,
  isSameScene,
  shouldReframe,
  type MapMark,
  type MapScene,
} from "./mapFrame"

/** 그 자리가 맞는지 알아볼 수 있는 크기 — 동네가 한눈에 들어온다. 숫자가 클수록 넓게 보인다. */
const NEIGHBORHOOD_LEVEL = 4

// 점은 포인트 컬러(파랑)에 둘레로 퍼져 나가는 고리를 두른다 — 지금도 살아 있는 위치라는 뜻이다.
// 핀은 두 번째 포인트 컬러(민트)다. 색은 `tailwind.config.ts` 에 있는 것만 쓴다.
const lookStyle: Record<MapMark["look"], string> = {
  dot: "relative h-[18px] w-[18px] rounded-full border-[3px] border-white bg-blue01 shadow-[0_2px_6px_rgba(32,32,32,0.3)] before:absolute before:-inset-[3px] before:-z-10 before:animate-map-ripple before:rounded-full before:bg-blue01 before:content-[''] motion-reduce:before:hidden",
  pin: "h-[24px] w-[24px] rotate-45 rounded-[50%_50%_0_50%] border-[3px] border-white bg-mint01 shadow-[0_2px_6px_rgba(32,32,32,0.3)]",
}
/** 표시의 어디가 그 자리에 닿는가. 점은 한가운데, 핀은 아래 끝. */
const lookAnchor: Record<MapMark["look"], number> = { dot: 0.5, pin: 1.2 }

export type MapWidget = {
  /** 표시를 지도에 올리고, 규칙에 따라 지도를 옮긴다. 바뀐 게 없으면 아무 일도 하지 않는다. */
  show(scene: MapScene): void
  /** 사용자가 지도를 손으로 건드렸다 */
  touched(): void
  remove(): void
}

/**
 * 카카오 지도 한 장을 `container` 에 그린다. React 바깥의 위젯이다 —
 * 무엇을 올리고 어느 것을 비출지는 `show` 로 받고, 언제 옮길지는 `mapFrame` 의 규칙을 따른다.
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
  let shown: MapScene | null = null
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

  return {
    show(scene) {
      if (shown !== null && isSameScene(shown, scene)) return

      place(scene.marks)
      const point = focusPoint(scene)
      if (point && shouldReframe(shown, scene, movedByHand)) {
        map.setLevel(NEIGHBORHOOD_LEVEL)
        map.setCenter(toLatLng(point))
        // 옮긴 지도는 손으로 옮기기 전의 지도다. 여기서부터 다시 따라간다.
        movedByHand = false
      }
      shown = scene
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
