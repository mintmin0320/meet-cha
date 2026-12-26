"use client"

import { useSyncExternalStore } from "react"

import { locationStore } from "@/shared/location/useLocation"

import { createCurrentPlaceStore, type CurrentPlace } from "../currentPlace"
import { describeCurrentPlace } from "../tripActions"

const currentPlaceStore = createCurrentPlaceStore(
  locationStore,
  describeCurrentPlace,
)

/**
 * 지금 있는 곳. 이 훅을 쓰는 화면이 뜨면 브라우저가 위치 권한을 묻고,
 * 화면이 떠 있는 동안에만 위치를 추적한다.
 */
export function useCurrentPlace(): CurrentPlace {
  return useSyncExternalStore(
    currentPlaceStore.subscribe,
    currentPlaceStore.getSnapshot,
    currentPlaceStore.getServerSnapshot,
  )
}
