import "server-only"

/**
 * 주소를 좌표로 바꾸는 수단 — 카카오 로컬 API 의 주소 검색.
 *
 * 키는 서버에만 둔다(`KAKAO_REST_API_KEY`). 브라우저에서 부르지 않는다.
 */

import type { Coordinates } from "@/shared/location/coordinates"

import type { PlaceName } from "./currentPlace"

export type GeocodeResult =
  | { status: "found"; coordinates: Coordinates }
  /** 조회는 됐는데 그 주소에 해당하는 위치가 없다 */
  | { status: "notFound" }
  /** 키가 없거나, 바깥 조회가 실패했거나, 응답을 읽지 못했다 */
  | { status: "unavailable" }

export type AddressResult =
  | { status: "found"; name: PlaceName }
  /** 조회는 됐는데 그 자리에 주소가 없다 (바다 위, 나라 밖) */
  | { status: "notFound" }
  | { status: "unavailable" }

export type Geocoder = {
  locate(address: string): Promise<GeocodeResult>
  /** 좌표가 가리키는 자리의 주소. */
  describe(coordinates: Coordinates): Promise<AddressResult>
}

const ENDPOINT = "https://dapi.kakao.com/v2/local/search/address.json"
const DESCRIBE_ENDPOINT =
  "https://dapi.kakao.com/v2/local/geo/coord2address.json"
const TIMEOUT_MS = 8000

function textIn(value: unknown, key: string): string {
  if (typeof value !== "object" || value === null || !(key in value)) return ""
  const text = (value as Record<string, unknown>)[key]
  return typeof text === "string" ? text.trim() : ""
}

/**
 * 좌표 → 주소 응답을 읽는다. 도로명 주소가 있으면 건물 이름을 붙여 쓰고,
 * 없으면(공원, 강변, 광장) 지번 주소를 쓴다.
 */
export function readAddress(body: unknown): AddressResult {
  if (typeof body !== "object" || body === null || !("documents" in body))
    return { status: "unavailable" }

  const documents = body.documents
  if (!Array.isArray(documents)) return { status: "unavailable" }

  const first: unknown = documents[0]
  if (typeof first !== "object" || first === null) return { status: "notFound" }

  const road = "road_address" in first ? first.road_address : null
  const roadAddress = textIn(road, "address_name")
  if (roadAddress) {
    const building = textIn(road, "building_name")
    return {
      status: "found",
      name: {
        roadAddress,
        label: building ? `${roadAddress} (${building})` : roadAddress,
      },
    }
  }

  const lot = textIn("address" in first ? first.address : null, "address_name")
  return lot
    ? { status: "found", name: { roadAddress: lot, label: lot } }
    : { status: "notFound" }
}

/** 카카오에 묻는다. 키가 없거나 닿지 못했으면 null. */
async function askKakao(url: string, what: string): Promise<unknown> {
  const key = process.env.KAKAO_REST_API_KEY?.trim()
  if (!key) {
    console.error(`KAKAO_REST_API_KEY 가 없어 ${what}을 하지 못했다`)
    return null
  }

  try {
    const response = await fetch(url, {
      headers: { Authorization: `KakaoAK ${key}` },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) {
      console.error(`카카오 ${what}이 ${response.status} 로 실패했다`)
      return null
    }
    return await response.json()
  } catch (error) {
    console.error(`카카오 ${what}에 닿지 못했다`, error)
    return null
  }
}

function readCoordinates(body: unknown): GeocodeResult {
  if (typeof body !== "object" || body === null || !("documents" in body))
    return { status: "unavailable" }

  const documents = body.documents
  if (!Array.isArray(documents)) return { status: "unavailable" }

  const first: unknown = documents[0]
  if (typeof first !== "object" || first === null) return { status: "notFound" }

  // 좌표는 글자로 온다.
  const longitude = Number("x" in first ? first.x : NaN)
  const latitude = Number("y" in first ? first.y : NaN)
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude))
    return { status: "unavailable" }

  return { status: "found", coordinates: { longitude, latitude } }
}

export const geocoder: Geocoder = {
  async locate(address) {
    const body = await askKakao(
      `${ENDPOINT}?${new URLSearchParams({ query: address, size: "1" })}`,
      "주소 검색",
    )
    return body === null ? { status: "unavailable" } : readCoordinates(body)
  },

  async describe({ longitude, latitude }) {
    const body = await askKakao(
      `${DESCRIBE_ENDPOINT}?${new URLSearchParams({ x: String(longitude), y: String(latitude) })}`,
      "좌표의 주소 조회",
    )
    return body === null ? { status: "unavailable" } : readAddress(body)
  },
}
