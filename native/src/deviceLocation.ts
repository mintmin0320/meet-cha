import type { BridgeLocationReading } from "@meet-cha/bridge"
import * as Location from "expo-location"

/** 기기가 오차를 알려 주지 않은 위치는 흐릿한 것으로 친다 — 웹은 이 값으로 도착을 판정하지 않는다. */
const UNKNOWN_ACCURACY_METERS = 10_000

/** 「앱을 켜 둔 동안만」 권한을 묻는다. 이미 답했으면 창 없이 그 답이 온다. */
export async function askLocation(): Promise<"granted" | "denied"> {
  const { status } = await Location.requestForegroundPermissionsAsync()
  return status === "granted" ? "granted" : "denied"
}

/** 기기의 위치 추적을 열고, 닫는 함수를 돌려준다. 앱이 앞에 떠 있는 동안에만 소식이 온다. */
export async function watchLocation(
  onReading: (reading: BridgeLocationReading) => void,
): Promise<() => void> {
  const subscription = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, distanceInterval: 5 },
    ({ coords }) =>
      onReading({
        kind: "fix",
        fix: {
          coordinates: {
            longitude: coords.longitude,
            latitude: coords.latitude,
          },
          accuracyMeters: coords.accuracy ?? UNKNOWN_ACCURACY_METERS,
        },
      }),
    () => onReading({ kind: "unavailable" }),
  )
  return () => subscription.remove()
}
