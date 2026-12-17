import "server-only"

import { randomUUID } from "node:crypto"

import type { Place } from "../meeting"
import { markBestRoute, type Route, type Transport } from "./trip"

/**
 * 경로 후보를 찾는 수단 — **지금은 지어낸 값이다. 실제 경로가 아니다.**
 *
 * 화면과 흐름을 먼저 세우려고, 주소 두 개로부터 **늘 같은 값이 나오는 후보 다섯**을 만든다.
 * 지도와는 아무 상관이 없다. 주소 → 좌표(#11), 경로 조회(#13) 연동이 붙으면 이 파일만 갈아끼운다.
 * 그때 `ROUTES_ARE_PROVISIONAL` 을 false 로 내리면 화면의 예시 표시도 같이 사라진다.
 */
export const ROUTES_ARE_PROVISIONAL = true

export type RouteFinder = {
  find(from: Place, to: Place): Promise<Route[]>
}

const ROUTE_COUNT = 5
/** 바깥 조회를 기다리는 시간을 흉내 낸다. 찾는 중 화면이 실제로 보이게 하려는 것. */
const PRETEND_LATENCY_MS = 1200
const LONG_HAUL_FROM_MINUTES = 90

type RouteShape = {
  transports: Transport[]
  /** 기준 시간에 더하는 분 */
  extraMinutes: number
  wonPerMinute: number
  baseFareWon: number
}

const nearbyShapes: RouteShape[] = [
  {
    transports: ["subway"],
    extraMinutes: 0,
    wonPerMinute: 12,
    baseFareWon: 1400,
  },
  {
    transports: ["cityBus", "subway"],
    extraMinutes: -6,
    wonPerMinute: 14,
    baseFareWon: 1500,
  },
  {
    transports: ["cityBus"],
    extraMinutes: 14,
    wonPerMinute: 8,
    baseFareWon: 1500,
  },
  {
    transports: ["subway"],
    extraMinutes: 9,
    wonPerMinute: 10,
    baseFareWon: 1400,
  },
  {
    transports: ["cityBus", "subway"],
    extraMinutes: 21,
    wonPerMinute: 9,
    baseFareWon: 1500,
  },
]

const longHaulShapes: RouteShape[] = [
  {
    transports: ["train"],
    extraMinutes: -25,
    wonPerMinute: 260,
    baseFareWon: 4800,
  },
  {
    transports: ["expressBus", "intercityBus"],
    extraMinutes: 20,
    wonPerMinute: 110,
    baseFareWon: 3200,
  },
  {
    transports: ["train", "expressBus"],
    extraMinutes: 0,
    wonPerMinute: 170,
    baseFareWon: 4000,
  },
  {
    transports: ["intercityBus"],
    extraMinutes: 38,
    wonPerMinute: 95,
    baseFareWon: 2900,
  },
  {
    transports: ["train"],
    extraMinutes: 12,
    wonPerMinute: 150,
    baseFareWon: 4800,
  },
]

function hash(text: string): number {
  let value = 0
  for (const char of text) value = (value * 31 + char.codePointAt(0)!) >>> 0
  return value
}

function roundToHundred(won: number): number {
  return Math.round(won / 100) * 100
}

export const routeFinder: RouteFinder = {
  async find(from, to) {
    await new Promise((resolve) => setTimeout(resolve, PRETEND_LATENCY_MS))

    const seed = hash(
      `${from.roadAddress ?? from.label}→${to.roadAddress ?? to.label}`,
    )
    const baseMinutes = 25 + (seed % 200)
    const shapes =
      baseMinutes >= LONG_HAUL_FROM_MINUTES ? longHaulShapes : nearbyShapes

    return markBestRoute(
      shapes.slice(0, ROUTE_COUNT).map((shape, index) => {
        const durationMinutes = Math.max(8, baseMinutes + shape.extraMinutes)
        return {
          id: randomUUID(),
          transports: shape.transports,
          durationMinutes,
          fareWon: roundToHundred(
            shape.baseFareWon + durationMinutes * shape.wonPerMinute,
          ),
          transferCount:
            shape.transports.length - 1 + ((seed >>> (index * 3)) % 2),
        }
      }),
    )
  },
}
