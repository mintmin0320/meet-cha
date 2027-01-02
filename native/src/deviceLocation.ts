import type {
  BridgeBackgroundPermission,
  BridgeLocationReading,
} from "@meet-cha/bridge"
import * as Location from "expo-location"

import type { MeasuredLocation } from "./backgroundReporter"

/** 기기가 오차를 알려 주지 않은 위치는 흐릿한 것으로 친다 — 웹은 이 값으로 도착을 판정하지 않는다. */
const UNKNOWN_ACCURACY_METERS = 10_000

/** 기기가 읽은 것을 우리 모양으로 옮긴다. */
export function toMeasured({
  coords,
  timestamp,
}: Location.LocationObject): MeasuredLocation {
  return {
    coordinates: { longitude: coords.longitude, latitude: coords.latitude },
    accuracyMeters: coords.accuracy ?? UNKNOWN_ACCURACY_METERS,
    measuredAt: new Date(timestamp).toISOString(),
  }
}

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
    (location) => {
      const { coordinates, accuracyMeters } = toMeasured(location)
      onReading({ kind: "fix", fix: { coordinates, accuracyMeters } })
    },
    () => onReading({ kind: "unavailable" }),
  )
  return () => subscription.remove()
}

function toBackgroundPermission(
  status: Location.PermissionStatus,
): BridgeBackgroundPermission {
  if (status === Location.PermissionStatus.GRANTED) return "granted"
  return status === Location.PermissionStatus.DENIED ? "denied" : "askable"
}

/** 「항상 허용」인지 읽는다. 창을 띄우지 않는다. */
export async function readBackgroundPermission() {
  const { status } = await Location.getBackgroundPermissionsAsync()
  return toBackgroundPermission(status)
}

/**
 * 「항상 허용」을 묻는다. 「앱을 쓰는 동안」을 먼저 허락받은 뒤여야 한다.
 * iOS 는 한 번만 묻는다 — 거절한 뒤에는 창 없이 거절이 온다.
 * 창에서 고르기도 전에 거절로 답할 때가 있다. 진짜 답은 상태를 다시 읽어야 안다(`permissionRelay`).
 */
export async function askBackgroundPermission(): Promise<BridgeBackgroundPermission> {
  const { status } = await Location.requestBackgroundPermissionsAsync()
  return toBackgroundPermission(status)
}
