"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { distanceMeters, type Coordinates } from "@/shared/location/coordinates"
import { locationStore, useLocation } from "@/shared/location/useLocation"

import { Receipt } from "../../trip/ui/Receipt"
import { reportLocation } from "../liveTripActions"
import { createLocationReporter } from "../locationReporter"

import { BackgroundPermissionNotice } from "./BackgroundPermissionNotice"
import { DistanceHeadline } from "./DistanceHeadline"
import { LiveTripMap } from "./LiveTripMap"

type LiveTripTrackerProps = {
  meetingId: string
  /** 만날 곳의 주소. 위치를 모르는 동안에도 어디로 가는지 보인다 */
  spotLabel: string
  /** 만날 곳의 좌표. 남은 거리를 기기에서 계산한다 */
  spot: Coordinates | null
}

const waitingCopy = {
  unasked: "위치를 확인하고 있어요",
  denied: "위치 권한을 허용해야 친구에게 오고 있는 걸 보여 줄 수 있어요",
  unavailable: "지금은 위치를 확인할 수 없어요",
} as const

/**
 * 가는 중인 사람의 화면에 떠 있는 동안 내 위치를 서버로 올리고, 지도 위 내 위치와 만날 곳, 남은 거리를 보여 준다.
 * 화면을 끄거나 다른 앱으로 가면 여기서는 멈춘다(웹의 한계) — 앱이면 그동안 앱이 올린다. 돌아오면 이어서 올린다.
 */
export function LiveTripTracker({
  meetingId,
  spotLabel,
  spot,
}: LiveTripTrackerProps) {
  const location = useLocation()
  const router = useRouter()

  // 위치 저장소(React 바깥)에서 서버(바깥)로 흘려보낸다. 화면이 그려지는 것과 무관하게 돈다.
  useEffect(() => {
    const reporter = createLocationReporter({
      send(report) {
        reportLocation(meetingId, report)
          .then((result) => {
            // 다른 데서 끝났으면(도착, 시간 초과) 화면을 다시 받아 제자리로 간다.
            if (result && result.phase !== "onTheWay") router.refresh()
          })
          .catch(() => {
            // 잠깐 끊긴 것이다. 움직이지 않아도 간격이 차면 다시 올린다.
            reporter.failed(report)
          })
      },
      now: () => Date.now(),
      setTimer: (run, delayMs) => window.setTimeout(run, delayMs),
      clearTimer: (timer) => window.clearTimeout(timer as number),
    })

    function pass() {
      const state = locationStore.getSnapshot()
      if (state.permission === "granted") reporter.report(state.fix)
    }
    const unsubscribe = locationStore.subscribe(pass)
    pass()

    return () => {
      unsubscribe()
      reporter.stop()
    }
  }, [meetingId, router])

  const me = location.permission === "granted" ? location.fix.coordinates : null
  const remaining = me && spot ? distanceMeters(me, spot) : null

  return (
    <>
      <DistanceHeadline
        title="고생하는 중이에요"
        meters={remaining}
        unknown={
          location.permission === "granted"
            ? "남은 거리를 알 수 없어요"
            : waitingCopy[location.permission]
        }
      >
        {remaining !== null && <p>만날 곳까지 남은 직선 거리</p>}
        <p>{spotLabel}</p>
      </DistanceHeadline>
      {/* 위치를 아직 모르거나 권한을 거절했어도 만날 곳은 지도에 보인다. */}
      {spot && (
        <div className="mt-[20px]">
          <Receipt>
            <LiveTripMap
              traveler={me}
              spot={spot}
              travelerName="내 위치"
              whenTravelerMissing="wait"
              className="h-[min(380px,38dvh)]"
            />
          </Receipt>
        </div>
      )}
      {/* 「앱을 쓰는 동안」을 허락받아야 「항상」을 물을 수 있다. */}
      {location.permission === "granted" && <BackgroundPermissionNotice />}
    </>
  )
}
