import type { OdsayRouteReading } from "../odsayRoute"
import type { RouteEndsFailure } from "../routeFinder"
import type { Transport } from "../trip"

type RouteSearchFailure =
  RouteEndsFailure | Extract<OdsayRouteReading, { ok: false }>["reason"]

/** 경로를 알아보지 못했을 때의 안내. 좌표를 찾는 서버와 경로를 조회하는 브라우저가 같이 쓴다. */
export const routeSearchError: Record<RouteSearchFailure, string> = {
  placeNotFound: "주소의 위치를 찾지 못했어요. 다른 주소로 골라 주세요.",
  tooClose: "걸어갈 만큼 가까운 곳이에요. 조금 더 먼 곳으로 골라 주세요.",
  noRoute:
    "대중교통으로 가는 경로를 찾지 못했어요. 다른 주소로 다시 해 주세요.",
  unavailable: "지금은 경로를 알아볼 수 없어요. 잠시 뒤 다시 해 주세요.",
}

type TransportTone = "blue" | "mint" | "yellow"

const transportTone: Record<Transport, TransportTone> = {
  subway: "blue",
  train: "blue",
  intercityBus: "mint",
  expressBus: "mint",
  cityBus: "yellow",
  air: "yellow",
}

const badgeStyle: Record<TransportTone, string> = {
  blue: "bg-[#E5EBFF] text-[#6687FC]",
  mint: "bg-[#DFF4F2] text-[#54D8C7]",
  yellow: "bg-[#FDF2D5] text-[#F3C64F]",
}

const textStyle: Record<TransportTone, string> = {
  blue: "text-[#6687FC]",
  mint: "text-[#54D8C7]",
  yellow: "text-[#F3C64F]",
}

export const transportLabel: Record<Transport, string> = {
  subway: "지하철",
  cityBus: "시내버스",
  intercityBus: "시외버스",
  expressBus: "고속버스",
  train: "열차",
  air: "항공",
}

export function transportBadgeStyle(transport: Transport): string {
  return badgeStyle[transportTone[transport]]
}

export function transportTextStyle(transport: Transport): string {
  return textStyle[transportTone[transport]]
}

/** 교통수단을 대표하는 그림. 그림이 셋뿐이라 가까운 것으로 묶는다. */
export function transportIcon(transport: Transport): string {
  if (transport === "subway" || transport === "train")
    return "/route/subway.svg"
  if (transport === "cityBus") return "/route/city-bus.svg"
  return "/route/intercity-bus.svg"
}

/** 분을 「n시간 m분」의 두 조각으로 가른다. */
export function splitDuration(durationMinutes: number) {
  return {
    hours: Math.floor(durationMinutes / 60),
    minutes: durationMinutes % 60,
  }
}
