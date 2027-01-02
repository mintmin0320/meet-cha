import * as Location from "expo-location"
import * as TaskManager from "expo-task-manager"
import { AppState } from "react-native"

import {
  createBackgroundReporter,
  type MeasuredLocation,
} from "./backgroundReporter"
import { readBackgroundPermission, toMeasured } from "./deviceLocation"
import { createReportTicketKeeper } from "./reportTicketKeeper"
import { ticketStorage } from "./ticketStorage"
import { uploadLocation } from "./uploadLocation"
import { WEB_ORIGIN } from "./webAddress"

/**
 * 화면이 꺼진 동안의 추적. **화면 코드 바깥에서 한 번 읽혀야 한다**(`index.ts`) —
 * 기기가 앱을 화면 없이 깨울 때 이 작업부터 찾는다.
 */
const TASK = "meetcha.background-location"

/** 이만큼 움직일 때마다 읽는다. 걸어 보고 정한다(스펙 6단계). */
const DISTANCE_METERS = 20

export const ticketKeeper = createReportTicketKeeper(ticketStorage)

/** 화면이 떠 있으면 웹에 말을 건네는 길. 화면 없이 깨어났으면 없다 */
let tellWeb: (() => void) | null = null
export function onTicketMissing(listener: () => void): () => void {
  tellWeb = listener
  return () => {
    if (tellWeb === listener) tellWeb = null
  }
}

export const backgroundReporter = createBackgroundReporter({
  tickets: ticketKeeper,
  isAllowed: async () => (await readBackgroundPermission()) === "granted",
  isInFront: () => AppState.currentState === "active",
  tracking: {
    isOn: () => Location.hasStartedLocationUpdatesAsync(TASK),
    start: () =>
      Location.startLocationUpdatesAsync(TASK, {
        accuracy: Location.Accuracy.High,
        distanceInterval: DISTANCE_METERS,
        activityType: Location.ActivityType.OtherNavigation,
        // 멈춰 서 있다고 기기가 추적을 끄면 다시 움직여도 모른다.
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
      }),
    stop: () => Location.stopLocationUpdatesAsync(TASK),
  },
  upload: (kept, location) => uploadLocation(WEB_ORIGIN, kept, location),
  askForTicket: () => tellWeb?.(),
  setTimer: (run, delayMs) => setTimeout(run, delayMs),
  clearTimer: (timer) => clearTimeout(timer as ReturnType<typeof setTimeout>),
})

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(
  TASK,
  async ({ data, error }) => {
    // 잠깐 못 잡은 것이다. 다음 위치가 오면 이어진다.
    if (error || !data) return
    const locations: MeasuredLocation[] = data.locations.map(toMeasured)
    await backgroundReporter.located(locations)
  },
)
