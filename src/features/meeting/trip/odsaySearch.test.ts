import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { searchOdsay } from "./odsaySearch"

const from = { longitude: 126.9779, latitude: 37.5664 }
const to = { longitude: 127.0276, latitude: 37.4979 }

const subwayRoute = {
  result: {
    path: [
      { info: { totalTime: 40, payment: 1650 }, subPath: [{ trafficType: 1 }] },
    ],
  },
}

function stubOdsay(answer: unknown, status = 200) {
  const fetchMock = vi.fn<(input: string | URL | Request) => Promise<Response>>(
    async () => Response.json(answer, { status }),
  )
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_ODSAY_WEB_KEY", "odsay-web-key")
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe("브라우저에서 경로를 조회한다", () => {
  it("두 좌표 사이의 경로를 후보로 읽어 돌려준다", async () => {
    stubOdsay(subwayRoute)

    expect(await searchOdsay(from, to)).toEqual({
      ok: true,
      routes: [
        {
          transports: ["subway"],
          durationMinutes: 40,
          fareWon: 1650,
          transferCount: 0,
        },
      ],
    })
  })

  it("키의 + 는 인코딩해서 보낸다 — 그대로 붙이면 공백으로 읽혀 인증이 실패한다", async () => {
    vi.stubEnv("NEXT_PUBLIC_ODSAY_WEB_KEY", "ab+cd/ef")
    const lookups = stubOdsay(subwayRoute)

    await searchOdsay(from, to)

    expect(String(lookups.mock.calls[0][0])).toContain("apiKey=ab%2Bcd%2Fef")
  })

  it("너무 가깝다는 답은 그대로 전한다", async () => {
    stubOdsay({ error: { msg: "출, 도착지가 700m이내입니다.", code: "-98" } })

    expect(await searchOdsay(from, to)).toEqual({
      ok: false,
      reason: "tooClose",
    })
  })

  it("조회가 실패하면 지금은 알아볼 수 없다고 답한다", async () => {
    stubOdsay({}, 500)

    expect(await searchOdsay(from, to)).toEqual({
      ok: false,
      reason: "unavailable",
    })
  })

  it("키가 없으면 바깥에 묻지 않고 지금은 알아볼 수 없다고 답한다", async () => {
    vi.stubEnv("NEXT_PUBLIC_ODSAY_WEB_KEY", "")
    const lookups = stubOdsay(subwayRoute)

    expect(await searchOdsay(from, to)).toEqual({
      ok: false,
      reason: "unavailable",
    })
    expect(lookups).not.toHaveBeenCalled()
  })
})
