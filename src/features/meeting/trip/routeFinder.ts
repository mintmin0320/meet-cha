import "server-only"

import { randomUUID } from "node:crypto"

import type { Place } from "../meeting"
import { geocoder, type Coordinates } from "./geocoder"
import { readOdsayRoutes, type RouteDraft } from "./odsayRoute"
import { markBestRoute, type Route } from "./trip"

/**
 * 경로 후보를 찾는 수단 — 두 주소를 좌표로 바꾸고(카카오) 그 사이의 대중교통 경로를 조회한다(ODsay).
 *
 * 키는 서버에만 둔다(`ODSAY_API_KEY`). ODsay 는 등록한 서버 IP 에서 온 요청만 받는다.
 *
 * **도시 간 경로의 시간·요금은 역·터미널 사이 구간만이다.** 집에서 역까지, 역에서 만날 곳까지는
 * ODsay 가 이 조회에 담아 주지 않는다.
 */

export type RouteSearchFailure =
  /** 주소에 해당하는 위치를 찾지 못했다 */
  | "placeNotFound"
  /** 두 곳이 너무 가까워 대중교통 경로가 없다 */
  | "tooClose"
  | "noRoute"
  /** 바깥 조회가 실패했다. 하루 한도를 넘긴 경우도 여기로 온다 */
  | "unavailable"

export type RouteSearch =
  { ok: true; routes: Route[] } | { ok: false; reason: RouteSearchFailure }

export type RouteFinder = {
  find(from: Place, to: Place): Promise<RouteSearch>
}

const ENDPOINT = "https://api.odsay.com/v1/api/searchPubTransPathT"
const TIMEOUT_MS = 10000

/**
 * 같은 출발·도착은 다시 조회하지 않는다 — ODsay 무료 한도가 하루 30회다.
 * 답이 정해진 결과(후보가 나왔다 / 너무 가깝다 / 경로가 없다)만 기억한다.
 * 조회 실패는 기억하지 않아 다음에 다시 시도한다.
 *
 * 서버 메모리에 둔다. 재시작하면 비고, 인스턴스가 여럿이면 서로 모른다 — 그만큼 한도를 더 쓴다.
 * 약속과 달리 잃어도 다시 조회하면 되는 값이라 DB 에 두지 않았다.
 */
type Remembered = {
  outcome:
    | { ok: true; routes: RouteDraft[] }
    | { ok: false; reason: "tooClose" | "noRoute" }
  rememberedAt: number
}

const REMEMBER_FOR_MS = 24 * 60 * 60 * 1000
const REMEMBER_LIMIT = 200
const remembered = new Map<string, Remembered>()

function recall(key: string): Remembered["outcome"] | null {
  const entry = remembered.get(key)
  if (!entry) return null
  if (Date.now() - entry.rememberedAt > REMEMBER_FOR_MS) {
    remembered.delete(key)
    return null
  }
  return entry.outcome
}

function remember(key: string, outcome: Remembered["outcome"]) {
  if (remembered.size >= REMEMBER_LIMIT) {
    // Map 은 넣은 순서를 지킨다. 가장 오래된 것부터 내보낸다.
    const oldest = remembered.keys().next().value
    if (oldest !== undefined) remembered.delete(oldest)
  }
  remembered.set(key, { outcome, rememberedAt: Date.now() })
}

/** 약속마다 후보 번호를 새로 붙인다. 기억해 둔 값을 여러 약속이 같은 번호로 나눠 쓰지 않게. */
function toRoutes(drafts: RouteDraft[]): Route[] {
  return markBestRoute(drafts.map((draft) => ({ ...draft, id: randomUUID() })))
}

async function searchOdsay(from: Coordinates, to: Coordinates) {
  const key = process.env.ODSAY_API_KEY?.trim()
  if (!key) {
    console.error("ODSAY_API_KEY 가 없어 경로를 조회하지 못했다")
    return { ok: false, reason: "unavailable" } as const
  }

  try {
    const query = new URLSearchParams({
      SX: String(from.longitude),
      SY: String(from.latitude),
      EX: String(to.longitude),
      EY: String(to.latitude),
      apiKey: key,
    })
    const response = await fetch(`${ENDPOINT}?${query}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) {
      console.error(`ODsay 경로 조회가 ${response.status} 로 실패했다`)
      return { ok: false, reason: "unavailable" } as const
    }

    const body: unknown = await response.json()
    const reading = readOdsayRoutes(body)
    if (!reading.ok && reading.reason === "unavailable") {
      // 키·IP·한도 문제가 여기로 온다. 응답에 키는 실려 오지 않는다.
      console.error(
        "ODsay 가 경로 대신 오류를 돌려줬다",
        JSON.stringify(body).slice(0, 300),
      )
    }
    return reading
  } catch (error) {
    // 주소에 키가 들어 있어 오류 객체를 통째로 찍지 않는다.
    console.error(
      "ODsay 경로 조회에 닿지 못했다",
      error instanceof Error ? error.name : "알 수 없는 오류",
    )
    return { ok: false, reason: "unavailable" } as const
  }
}

export const routeFinder: RouteFinder = {
  async find(from, to) {
    if (!from.roadAddress || !to.roadAddress) {
      return { ok: false, reason: "placeNotFound" }
    }

    const key = `${from.roadAddress}→${to.roadAddress}`
    const known = recall(key)
    if (known) {
      return known.ok ? { ok: true, routes: toRoutes(known.routes) } : known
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

    const reading = await searchOdsay(fromSpot.coordinates, toSpot.coordinates)
    if (!reading.ok) {
      if (reading.reason === "unavailable") return reading

      const settled = { ok: false, reason: reading.reason } as const
      remember(key, settled)
      return settled
    }

    remember(key, reading)
    return { ok: true, routes: toRoutes(reading.routes) }
  },
}
