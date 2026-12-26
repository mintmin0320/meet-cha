"use client"

import { useSyncExternalStore } from "react"

import { createBrowserLocationSource } from "./browserLocationSource"
import { createLocationStore, type LocationState } from "./locationStore"

/** 앱 전체에 하나다. 위치가 어디서 오는지는 여기서만 정한다 — 화면은 모른다. */
export const locationStore = createLocationStore(
  createBrowserLocationSource(
    typeof navigator === "undefined" ? undefined : navigator.geolocation,
  ),
)

/**
 * 현재 위치와 권한 상태. 이 훅을 쓰는 화면이 하나라도 떠 있는 동안에만 위치를 추적한다.
 * 처음 쓰는 화면이 뜰 때 브라우저가 권한을 묻는다.
 */
export function useLocation(): LocationState {
  return useSyncExternalStore(
    locationStore.subscribe,
    locationStore.getSnapshot,
    locationStore.getServerSnapshot,
  )
}
