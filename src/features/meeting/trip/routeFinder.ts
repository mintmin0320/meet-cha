import "server-only"

import type { Coordinates } from "@/shared/location/coordinates"

import type { Place } from "../meeting"
import { geocoder } from "./geocoder"

/**
 * 경로를 조회할 두 지점을 찾는 수단 — 출발 지점과 만날 곳의 주소를 좌표로 바꾼다(카카오).
 *
 * 경로 조회 자체는 브라우저가 한다(`odsaySearch`). 서버가 나가는 IP 가 고정되지 않는 곳에
 * 배포하므로, IP 를 등록해야 하는 서버용 경로 조회 키를 쓸 수 없어서다.
 */

export type RouteEndsFailure =
  /** 주소에 해당하는 위치를 찾지 못했다 */
  | "placeNotFound"
  /** 바깥 조회가 실패했다 */
  | "unavailable"

export type RouteEnds =
  | { ok: true; from: Coordinates; to: Coordinates }
  | { ok: false; reason: RouteEndsFailure }

export type RouteFinder = {
  locate(from: Place, to: Place): Promise<RouteEnds>
}

export const routeFinder: RouteFinder = {
  async locate(from, to) {
    if (!from.roadAddress || !to.roadAddress) {
      return { ok: false, reason: "placeNotFound" }
    }

    const [fromSpot, toSpot] = await Promise.all([
      geocoder.locate(from.roadAddress),
      geocoder.locate(to.roadAddress),
    ])
    if (fromSpot.status === "unavailable" || toSpot.status === "unavailable") {
      return { ok: false, reason: "unavailable" }
    }
    if (fromSpot.status === "notFound" || toSpot.status === "notFound") {
      return { ok: false, reason: "placeNotFound" }
    }

    return { ok: true, from: fromSpot.coordinates, to: toSpot.coordinates }
  },
}
