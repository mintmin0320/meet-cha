import type { Route, Transport } from "./trip"

/**
 * ODsay 대중교통 길찾기 응답을 경로 후보로 읽는 규칙.
 *
 * 바깥 응답의 모양을 아는 곳은 여기뿐이다. 응답은 믿지 않고 모양을 보며 읽는다 —
 * 읽지 못한 후보는 버리고, 하나도 못 읽으면 경로가 없는 것으로 친다.
 *
 * 시내 조회와 도시 간 조회는 응답 모양이 다르다(요금·환승 필드가 다르다).
 * 그래서 두 쪽에 다 있는 **구간 목록**에서 교통수단과 환승 수를 센다.
 */

/** 아직 번호와 「가장 빠름」 표시가 붙지 않은 경로 후보. */
export type RouteDraft = Omit<Route, "id" | "isBest">

export type OdsayRouteReading =
  | { ok: true; routes: RouteDraft[] }
  | { ok: false; reason: "tooClose" | "noRoute" | "unavailable" }

/** 후보는 ODsay 가 내놓은 순서대로 앞에서부터 이만큼만 쓴다. */
export const ROUTE_CANDIDATE_COUNT = 5

/** 걸어서 가는 구간. 교통수단으로 세지 않는다. */
const WALK = 3

const transportByTrafficType: Record<number, Transport> = {
  1: "subway",
  2: "cityBus",
  4: "train",
  5: "expressBus",
  6: "intercityBus",
  7: "air",
}

const TOO_CLOSE_CODE = "-98"
const NO_RESULT_CODE = "-99"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function positiveNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : null
}

/** 오류는 객체 하나로도, 배열로도 온다. 첫 오류의 코드만 본다. */
function errorCode(error: unknown): string | null {
  const first = Array.isArray(error) ? error[0] : error
  if (!isRecord(first)) return null
  return typeof first.code === "string" || typeof first.code === "number"
    ? String(first.code)
    : null
}

function readPath(path: unknown): RouteDraft | null {
  if (!isRecord(path) || !isRecord(path.info) || !Array.isArray(path.subPath))
    return null

  const durationMinutes = positiveNumber(path.info.totalTime)
  // 시내 조회는 payment, 도시 간 조회는 totalPayment 에 요금이 온다.
  const fareWon =
    positiveNumber(path.info.payment) ?? positiveNumber(path.info.totalPayment)
  if (durationMinutes === null || fareWon === null) return null

  const rides = path.subPath
    .map((section) => (isRecord(section) ? section.trafficType : null))
    .filter((trafficType) => trafficType !== WALK)
  if (rides.length === 0) return null

  const transports: Transport[] = []
  for (const trafficType of rides) {
    const transport =
      typeof trafficType === "number"
        ? transportByTrafficType[trafficType]
        : undefined
    // 모르는 탈것이 섞인 경로는 이름을 잘못 붙이느니 내놓지 않는다.
    if (!transport) return null
    if (!transports.includes(transport)) transports.push(transport)
  }

  return {
    transports,
    durationMinutes: Math.round(durationMinutes),
    fareWon: Math.round(fareWon),
    transferCount: rides.length - 1,
  }
}

export function readOdsayRoutes(body: unknown): OdsayRouteReading {
  if (!isRecord(body)) return { ok: false, reason: "unavailable" }

  if ("error" in body) {
    const code = errorCode(body.error)
    if (code === TOO_CLOSE_CODE) return { ok: false, reason: "tooClose" }
    if (code === NO_RESULT_CODE) return { ok: false, reason: "noRoute" }
    return { ok: false, reason: "unavailable" }
  }

  const paths = isRecord(body.result) ? body.result.path : null
  if (!Array.isArray(paths)) return { ok: false, reason: "unavailable" }

  const routes = paths
    .map(readPath)
    .filter((route): route is RouteDraft => route !== null)
    .slice(0, ROUTE_CANDIDATE_COUNT)

  return routes.length > 0
    ? { ok: true, routes }
    : { ok: false, reason: "noRoute" }
}
