"use client"

import { useSyncExternalStore } from "react"

import { nativeBridge } from "../bridge/nativeBridge"

import {
  createBackgroundPermissionStore,
  type BackgroundPermission,
} from "./backgroundPermission"

const ASKED_KEY = "meetcha_background_asked"

/** 앱 전체에 하나다. 저장소를 못 쓰는 브라우저에서도 화면은 죽지 않는다. */
export const backgroundPermission = createBackgroundPermissionStore(
  nativeBridge,
  {
    wasAsked() {
      try {
        return window.localStorage.getItem(ASKED_KEY) !== null
      } catch {
        return false
      }
    },
    markAsked() {
      try {
        window.localStorage.setItem(ASKED_KEY, "1")
      } catch {
        // 못 적으면 다음에 안내가 한 번 더 뜬다.
      }
    },
  },
)

/** 「항상 허용」의 상태. 「앱을 쓰는 동안」을 허락받은 화면에서만 쓴다 — 그 전에는 물을 수 없다. */
export function useBackgroundPermission(): BackgroundPermission {
  return useSyncExternalStore(
    backgroundPermission.subscribe,
    backgroundPermission.getSnapshot,
    backgroundPermission.getServerSnapshot,
  )
}
