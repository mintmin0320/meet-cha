import type { NativeBridge } from "../bridge/nativeBridge"

import type { LocationSource } from "./locationStore"

/**
 * 앱 껍데기가 읽어 주는 위치를 받아 오는 출처. 앱 안에서는 브라우저의 위치 기능을 쓰지 않는다 —
 * 권한 창이 기기 것 하나만 뜬다.
 *
 * 추적을 여는 것도 닫는 것도 메시지다. 위치 저장소가 「첫 화면이 구독할 때 열고 마지막 화면이 떠나면 닫는다」를
 * 지키므로, 네이티브의 추적도 화면이 위치를 쓰는 동안에만 돈다.
 */
export function createNativeLocationSource(
  bridge: NativeBridge,
): LocationSource {
  return {
    watch(onReading) {
      const stopListening = bridge.subscribe((message) => {
        if (message.type === "location.reading") onReading(message.reading)
      })
      bridge.post({ type: "location.watch" })

      return () => {
        stopListening()
        bridge.post({ type: "location.unwatch" })
      }
    },
  }
}
