"use client"

import { useSyncExternalStore } from "react"

import { createBrowserLocationSource } from "./browserLocationSource"
import { isFakeLocationBuilt, pickLocationSource } from "./fakeLocation"
import {
  currentFakeLocation,
  subscribeFakeLocation,
} from "./fakeLocationBrowser"
import { createLocationStore, type LocationState } from "./locationStore"

/**
 * 앱 전체에 하나다. 위치가 어디서 오는지는 여기서만 정한다 — 화면은 모른다.
 * 가짜 위치를 쓰게 빌드한 로컬에서만 리모컨이 정한 자리가 끼어든다. 그 밖에는 브라우저 그대로다.
 */
export const locationStore = createLocationStore(
  pickLocationSource({
    fakeBuilt: isFakeLocationBuilt(),
    real: createBrowserLocationSource(
      typeof navigator === "undefined" ? undefined : navigator.geolocation,
    ),
    readFake: currentFakeLocation,
    onFakeChange: subscribeFakeLocation,
  }),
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
