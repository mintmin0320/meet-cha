import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// 서버 전용 표시는 테스트 실행기에서 불러오면 던진다. 여기서는 바깥 조회를 가짜로 바꿔 규칙만 본다.
vi.mock("server-only", () => ({}))

import { routeFinder } from "./routeFinder"

const KAKAO = "dapi.kakao.com"
const ODSAY = "api.odsay.com"

const located = { documents: [{ x: "126.9779", y: "37.5664" }] }
const busRoute = {
  result: {
    path: [
      {
        info: { totalTime: 44, payment: 1500 },
        subPath: [{ trafficType: 3 }, { trafficType: 2 }, { trafficType: 3 }],
      },
      {
        info: { totalTime: 40, payment: 1650 },
        subPath: [{ trafficType: 1 }],
      },
    ],
  },
}

type Answers = { kakao?: unknown; odsay?: unknown; odsayStatus?: number }

function stubLookups({
  kakao = located,
  odsay = busRoute,
  odsayStatus = 200,
}: Answers = {}) {
  const fetchMock = vi.fn(async (input: string | URL | Request) => {
    const url = String(input)
    if (url.includes(KAKAO)) return Response.json(kakao)
    if (url.includes(ODSAY))
      return Response.json(odsay, { status: odsayStatus })
    throw new Error(`예상하지 못한 조회: ${url}`)
  })
  vi.stubGlobal("fetch", fetchMock)
  return {
    calls: (host: string) =>
      fetchMock.mock.calls.filter(([input]) => String(input).includes(host))
        .length,
  }
}

/** 기억이 테스트끼리 섞이지 않게 주소를 매번 다르게 쓴다. */
let sequence = 0
function freshPlaces() {
  sequence += 1
  return {
    from: { label: "출발", roadAddress: `출발로 ${sequence}` },
    to: { label: "만날 곳", roadAddress: `만남로 ${sequence}` },
  }
}

beforeEach(() => {
  vi.stubEnv("KAKAO_REST_API_KEY", "kakao-test-key")
  vi.stubEnv("ODSAY_API_KEY", "odsay-test-key")
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe("경로 후보를 찾는다", () => {
  it("두 주소 사이의 후보를 돌려주고 가장 빠른 하나에 표시를 붙인다", async () => {
    stubLookups()
    const { from, to } = freshPlaces()

    const search = await routeFinder.find(from, to)

    expect(search.ok && search.routes.map((route) => route.isBest)).toEqual([
      false,
      true,
    ])
  })

  it("같은 출발·도착은 다시 조회하지 않는다 — 하루 조회 한도를 아낀다", async () => {
    const lookups = stubLookups()
    const { from, to } = freshPlaces()

    const first = await routeFinder.find(from, to)
    const second = await routeFinder.find(from, to)

    expect(lookups.calls(ODSAY)).toBe(1)
    expect(lookups.calls(KAKAO)).toBe(2)
    expect(
      second.ok && second.routes.map((route) => route.durationMinutes),
    ).toEqual(first.ok && first.routes.map((route) => route.durationMinutes))
  })

  it("다시 내줄 때도 후보 번호는 약속마다 새로 붙인다", async () => {
    stubLookups()
    const { from, to } = freshPlaces()

    const first = await routeFinder.find(from, to)
    const second = await routeFinder.find(from, to)

    expect(first.ok && second.ok && first.routes[0].id).not.toBe(
      second.ok && second.routes[0].id,
    )
  })

  it("너무 가깝다는 답도 기억해서 다시 묻지 않는다", async () => {
    const lookups = stubLookups({
      odsay: { error: { msg: "출, 도착지가 700m이내입니다.", code: "-98" } },
    })
    const { from, to } = freshPlaces()

    await routeFinder.find(from, to)
    const second = await routeFinder.find(from, to)

    expect(second).toEqual({ ok: false, reason: "tooClose" })
    expect(lookups.calls(ODSAY)).toBe(1)
  })

  it("조회가 실패한 건 기억하지 않고 다음에 다시 시도한다", async () => {
    const failing = stubLookups({ odsay: {}, odsayStatus: 500 })
    const { from, to } = freshPlaces()

    expect(await routeFinder.find(from, to)).toEqual({
      ok: false,
      reason: "unavailable",
    })
    expect(failing.calls(ODSAY)).toBe(1)

    const working = stubLookups()
    expect((await routeFinder.find(from, to)).ok).toBe(true)
    expect(working.calls(ODSAY)).toBe(1)
  })

  it("주소의 위치를 못 찾으면 경로를 조회하지 않는다", async () => {
    const lookups = stubLookups({ kakao: { documents: [] } })
    const { from, to } = freshPlaces()

    expect(await routeFinder.find(from, to)).toEqual({
      ok: false,
      reason: "placeNotFound",
    })
    expect(lookups.calls(ODSAY)).toBe(0)
  })

  it("키가 없으면 바깥에 묻지 않고 지금은 조회할 수 없다고 답한다", async () => {
    vi.stubEnv("ODSAY_API_KEY", "")
    const lookups = stubLookups()
    const { from, to } = freshPlaces()

    expect(await routeFinder.find(from, to)).toEqual({
      ok: false,
      reason: "unavailable",
    })
    expect(lookups.calls(ODSAY)).toBe(0)
  })
})
