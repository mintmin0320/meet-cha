"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"

import { KAKAO_MAP_KEY } from "@/shared/config/env"
import { cn } from "@/shared/lib/cn"
import type { Coordinates } from "@/shared/location/coordinates"

import { createKakaoMapScript } from "./kakaoMaps"
import type { MapFocus, MapMark } from "./mapFrame"
import { createMapLoader } from "./mapLoader"
import { createMapWidget, type MapWidget } from "./mapWidget"

/** 앱 전체에 하나다. 지도 화면이 몇이든 스크립트는 한 번만 불러온다. */
const mapLoader = createMapLoader(
  createKakaoMapScript(
    typeof document === "undefined" ? undefined : document,
    KAKAO_MAP_KEY,
    () => window.kakao?.maps,
  ),
)

type MapViewProps = {
  /** 비출 표시가 아직 없을 때 지도가 비추는 곳. 처음 그릴 때만 본다 */
  firstView: Coordinates
  /** 지도에 올릴 표시 */
  marks: MapMark[]
  /** 그 가운데 지도가 가까이에서 비출 표시. 없으면 지도는 보던 곳에 그대로 있다 */
  focus: MapFocus | null
  /** 지도의 크기와 모양. 크기는 쓰는 쪽이 정한다 */
  className?: string
}

/**
 * 지도 한 장. 무엇을 위한 지도인지는 모른다.
 * 지도를 불러오는 중이거나 못 불러왔으면 같은 크기의 빈 자리로 남는다 — 화면의 나머지는 밀리지 않는다.
 */
export function MapView({ firstView, marks, focus, className }: MapViewProps) {
  const loadState = useSyncExternalStore(
    mapLoader.subscribe,
    mapLoader.getSnapshot,
    mapLoader.getServerSnapshot,
  )
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetRef = useRef<MapWidget | null>(null)

  // 지도는 React 바깥의 위젯이다. 그릴 때마다 지금의 표시를 건넨다 — 바뀐 게 없으면 위젯이 흘려보낸다.
  useEffect(() => {
    const container = containerRef.current
    const maps = window.kakao?.maps
    if (loadState !== "ready" || !container || !maps) return

    widgetRef.current ??= createMapWidget(maps, container, firstView)
    widgetRef.current.show({ marks, focus })
  })

  // 자리가 사라지면 지도를 치운다.
  useEffect(
    () => () => {
      widgetRef.current?.remove()
      widgetRef.current = null
    },
    [],
  )

  const touched = () => widgetRef.current?.touched()

  return (
    <div
      ref={containerRef}
      data-map={loadState}
      className={cn("bg-[#F4F4F4]", className)}
      onPointerDownCapture={touched}
      onWheelCapture={touched}
    />
  )
}
