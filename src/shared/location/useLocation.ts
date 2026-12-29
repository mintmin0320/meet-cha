"use client"

import { useSyncExternalStore } from "react"

import { findNativeBridge } from "../bridge/nativeBridge"

import { createBrowserLocationSource } from "./browserLocationSource"
import { isFakeLocationBuilt, pickLocationSource } from "./fakeLocation"
import {
  currentFakeLocation,
  subscribeFakeLocation,
} from "./fakeLocationBrowser"
import { createLocationStore, type LocationState } from "./locationStore"
import { createNativeLocationSource } from "./nativeLocationSource"

/** 앱 껍데기 안이면 다리가 있다. 브라우저와 서버에서는 없다. */
const nativeBridge = findNativeBridge(
  typeof window === "undefined" ? undefined : window,
)

/**
 * 앱 전체에 하나다. 위치가 어디서 오는지는 여기서만 정한다 — 화면은 모른다.
 * 브라우저에서는 브라우저의 위치 기능에서, 앱 껍데기 안에서는 네이티브에서 온다.
 * 가짜 위치를 쓰게 빌드한 로컬에서만 리모컨이 정한 자리가 끼어든다. 그 밖에는 브라우저 그대로다.
 */
export const locationStore = createLocationStore(
  pickLocationSource({
    fakeBuilt: isFakeLocationBuilt(),
    real: nativeBridge
      ? createNativeLocationSource(nativeBridge)
      : createBrowserLocationSource(
          typeof navigator === "undefined" ? undefined : navigator.geolocation,
        ),
    readFake: currentFakeLocation,
    onFakeChange: subscribeFakeLocation,
  }),
)

/**
 * 현재 위치와 권한 상태. 이 훅을 쓰는 화면이 하나라도 떠 있는 동안에만 위치를 추적한다.
 * 처음 쓰는 화면이 뜰 때 브라우저(앱 안에서는 기기)가 권한을 묻는다.
 */
export function useLocation(): LocationState {
  return useSyncExternalStore(
    locationStore.subscribe,
    locationStore.getSnapshot,
    locationStore.getServerSnapshot,
  )
}
