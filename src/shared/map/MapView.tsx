"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"

import { KAKAO_MAP_KEY } from "@/shared/config/env"
import { cn } from "@/shared/lib/cn"
import type { Coordinates } from "@/shared/location/coordinates"

import { createKakaoMapScript } from "./kakaoMaps"
import { createMapLoader } from "./mapLoader"

/** 앱 전체에 하나다. 지도 화면이 몇이든 스크립트는 한 번만 불러온다. */
const mapLoader = createMapLoader(
  createKakaoMapScript(
    typeof document === "undefined" ? undefined : document,
    KAKAO_MAP_KEY,
    () => window.kakao?.maps,
  ),
)

/** 동네가 한눈에 들어오는 정도. 숫자가 클수록 넓게 보인다. */
const NEIGHBORHOOD_LEVEL = 4

type MapViewProps = {
  /** 지도가 비추는 곳 */
  center: Coordinates
  /** 지도의 크기와 모양. 크기는 쓰는 쪽이 정한다 */
  className?: string
}

/**
 * 지도 한 장. 무엇을 위한 지도인지는 모른다.
 * 지도를 불러오는 중이거나 못 불러왔으면 같은 크기의 빈 자리로 남는다 — 화면의 나머지는 밀리지 않는다.
 */
export function MapView({ center, className }: MapViewProps) {
  const loadState = useSyncExternalStore(
    mapLoader.subscribe,
    mapLoader.getSnapshot,
    mapLoader.getServerSnapshot,
  )
  const containerRef = useRef<HTMLDivElement>(null)
  const { longitude, latitude } = center

  // 지도는 React 바깥의 위젯이다. 자리가 생기면 그리고, 자리가 사라지면 치운다.
  useEffect(() => {
    const container = containerRef.current
    const maps = window.kakao?.maps
    if (loadState !== "ready" || !container || !maps) return

    new maps.Map(container, {
      center: new maps.LatLng(latitude, longitude),
      level: NEIGHBORHOOD_LEVEL,
    })
    return () => container.replaceChildren()
  }, [loadState, longitude, latitude])

  return (
    <div
      ref={containerRef}
      data-map={loadState}
      className={cn("bg-[#F4F4F4]", className)}
    />
  )
}
