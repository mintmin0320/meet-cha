import "server-only"

/**
 * 주소를 좌표로 바꾸는 수단 — 카카오 로컬 API 의 주소 검색.
 *
 * 키는 서버에만 둔다(`KAKAO_REST_API_KEY`). 브라우저에서 부르지 않는다.
 */

export type Coordinates = {
  longitude: number
  latitude: number
}

export type GeocodeResult =
  | { status: "found"; coordinates: Coordinates }
  /** 조회는 됐는데 그 주소에 해당하는 위치가 없다 */
  | { status: "notFound" }
  /** 키가 없거나, 바깥 조회가 실패했거나, 응답을 읽지 못했다 */
  | { status: "unavailable" }

export type Geocoder = {
  locate(address: string): Promise<GeocodeResult>
}

const ENDPOINT = "https://dapi.kakao.com/v2/local/search/address.json"
const TIMEOUT_MS = 8000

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
    const key = process.env.KAKAO_REST_API_KEY?.trim()
    if (!key) {
      console.error("KAKAO_REST_API_KEY 가 없어 주소를 좌표로 바꾸지 못했다")
      return { status: "unavailable" }
    }

    try {
      const response = await fetch(
        `${ENDPOINT}?${new URLSearchParams({ query: address, size: "1" })}`,
        {
          headers: { Authorization: `KakaoAK ${key}` },
          cache: "no-store",
          signal: AbortSignal.timeout(TIMEOUT_MS),
        },
      )
      if (!response.ok) {
        console.error(`카카오 주소 검색이 ${response.status} 로 실패했다`)
        return { status: "unavailable" }
      }
      return readCoordinates(await response.json())
    } catch (error) {
      console.error("카카오 주소 검색에 닿지 못했다", error)
      return { status: "unavailable" }
    }
  },
}
