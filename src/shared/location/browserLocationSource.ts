import { readCoordinates } from "./coordinates"
import type { LocationSource } from "./locationStore"

/** 브라우저가 알려 주는 실패 가운데 「권한 거절」의 번호. 나머지는 못 잡았거나 시간 초과다. */
const PERMISSION_DENIED = 1

const WATCH_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  // 방금 읽어 둔 위치가 있으면 그걸 먼저 받는다. 첫 화면이 빨리 뜬다.
  maximumAge: 10_000,
  timeout: 20_000,
}

/**
 * 브라우저의 위치 기능에서 위치를 읽어 오는 출처.
 * `geolocation` 을 받아서 쓰는 건 브라우저 없이도 규칙을 시험하려는 것이다.
 */
export function createBrowserLocationSource(
  geolocation: Geolocation | undefined,
): LocationSource {
  return {
    watch(onReading) {
      if (!geolocation) {
        onReading({ kind: "unavailable" })
        return () => {}
      }

      const watchId = geolocation.watchPosition(
        ({ coords }) => {
          const coordinates = readCoordinates(coords)
          onReading(
            coordinates
              ? {
                  kind: "fix",
                  fix: { coordinates, accuracyMeters: coords.accuracy },
                }
              : { kind: "unavailable" },
          )
        },
        (error) =>
          onReading({
            kind: error.code === PERMISSION_DENIED ? "denied" : "unavailable",
          }),
        WATCH_OPTIONS,
      )
      return () => geolocation.clearWatch(watchId)
    },
  }
}
