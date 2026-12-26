import type { Coordinates } from "@/shared/location/coordinates"
import { readOdsayRoutes, type OdsayRouteReading } from "./odsayRoute"

/**
 * 두 좌표 사이의 대중교통 경로를 조회하는 수단 — **브라우저에서** ODsay 를 부른다.
 *
 * 키는 ODsay 의 Web 플랫폼 키다(`NEXT_PUBLIC_ODSAY_WEB_KEY`). 브라우저 번들에 실리고,
 * ODsay 콘솔에 등록한 주소에서 온 요청만 받는다. IP 를 등록하는 Server 키를 여기 넣으면 안 된다.
 *
 * 여기서 읽은 후보는 화면에 보여 주려는 것이 아니라 서버로 보내려는 것이다.
 * 서버는 받은 후보를 믿지 않고 모양을 다시 본다(`readRouteDrafts`).
 *
 * `NEXT_PUBLIC_ODSAY_MOCK=1` 이면 ODsay 를 부르지 않고 가짜 응답(`odsayMock`)을 읽는다 —
 * 로컬에서 하루 한도를 아끼려는 것이다. 배포 환경에는 이 값을 넣지 않는다.
 * 그렇게 빌드한 뒤에도 이 브라우저에서만 잠깐 진짜로 돌릴 수 있다(리모컨의 스위치) —
 * 특정 주소에서 나는 경로 문제는 가짜 응답으로는 못 본다.
 */

/** 이 브라우저에서 진짜로 조회하겠다는 표시를 두는 자리. 가짜 응답을 쓰게 빌드했을 때만 본다. */
export const REAL_ROUTES_KEY = "meetcha:real-routes"

/** 지금 경로 조회가 가짜 응답으로 도는가. */
export function usesMockRoutes(): boolean {
  if (process.env.NEXT_PUBLIC_ODSAY_MOCK !== "1") return false
  try {
    return globalThis.localStorage?.getItem(REAL_ROUTES_KEY) !== "1"
  } catch {
    // 저장소를 못 읽는 브라우저에서는 빌드한 대로 간다.
    return true
  }
}

const ENDPOINT = "https://api.odsay.com/v1/api/searchPubTransPathT"
const TIMEOUT_MS = 10000

export async function searchOdsay(
  from: Coordinates,
  to: Coordinates,
): Promise<OdsayRouteReading> {
  if (usesMockRoutes()) {
    // 가짜 응답은 켰을 때만 따로 받아 온다. 배포한 묶음에는 실리지 않는다.
    const { mockOdsayBody, MOCK_DELAY_MS } = await import("./odsayMock")
    await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))
    return readOdsayRoutes(mockOdsayBody)
  }

  const key = process.env.NEXT_PUBLIC_ODSAY_WEB_KEY?.trim()
  if (!key) {
    console.error("NEXT_PUBLIC_ODSAY_WEB_KEY 가 없어 경로를 조회하지 못했다")
    return { ok: false, reason: "unavailable" }
  }

  try {
    // 키에 `+` 가 들어 있을 수 있다. 인코딩 없이 붙이면 공백으로 읽혀 인증이 실패한다.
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
      return { ok: false, reason: "unavailable" }
    }

    const body: unknown = await response.json()
    const reading = readOdsayRoutes(body)
    if (!reading.ok && reading.reason === "unavailable") {
      // 키·등록 주소·한도 문제가 여기로 온다.
      console.error(
        "ODsay 가 경로 대신 오류를 돌려줬다",
        JSON.stringify(body).slice(0, 300),
      )
    }
    return reading
  } catch (error) {
    console.error(
      "ODsay 경로 조회에 닿지 못했다",
      error instanceof Error ? error.name : "알 수 없는 오류",
    )
    return { ok: false, reason: "unavailable" }
  }
}
