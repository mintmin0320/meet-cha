import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// 서버 전용 표시는 테스트 실행기에서 불러오면 던진다. 여기서는 바깥 조회를 가짜로 바꿔 규칙만 본다.
vi.mock("server-only", () => ({}))

import { routeFinder } from "./routeFinder"

const from = { label: "출발", roadAddress: "출발로 1" }
const to = { label: "만날 곳", roadAddress: "만남로 1" }

/** 주소마다 카카오가 돌려줄 답. 적지 않은 주소는 위치가 없는 것으로 답한다. */
function stubKakao(answers: Record<string, unknown>, status = 200) {
  const fetchMock = vi.fn(async (input: string | URL | Request) => {
    const address = new URL(String(input)).searchParams.get("query") ?? ""
    return Response.json(answers[address] ?? { documents: [] }, { status })
  })
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

beforeEach(() => {
  vi.stubEnv("KAKAO_REST_API_KEY", "kakao-test-key")
  vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe("경로를 조회할 두 지점을 찾는다", () => {
  it("출발 지점과 만날 곳의 좌표를 각각 돌려준다", async () => {
    stubKakao({
      "출발로 1": { documents: [{ x: "126.9779", y: "37.5664" }] },
      "만남로 1": { documents: [{ x: "127.0276", y: "37.4979" }] },
    })

    expect(await routeFinder.locate(from, to)).toEqual({
      ok: true,
      from: { longitude: 126.9779, latitude: 37.5664 },
      to: { longitude: 127.0276, latitude: 37.4979 },
    })
  })

  it("한쪽이라도 위치를 못 찾으면 주소를 못 찾았다고 알린다", async () => {
    stubKakao({ "출발로 1": { documents: [{ x: "126.9779", y: "37.5664" }] } })

    expect(await routeFinder.locate(from, to)).toEqual({
      ok: false,
      reason: "placeNotFound",
    })
  })

  it("주소 조회가 실패하면 지금은 알아볼 수 없다고 답한다", async () => {
    stubKakao({}, 500)

    expect(await routeFinder.locate(from, to)).toEqual({
      ok: false,
      reason: "unavailable",
    })
  })

  it("키가 없으면 바깥에 묻지 않고 지금은 알아볼 수 없다고 답한다", async () => {
    vi.stubEnv("KAKAO_REST_API_KEY", "")
    const lookups = stubKakao({})

    expect(await routeFinder.locate(from, to)).toEqual({
      ok: false,
      reason: "unavailable",
    })
    expect(lookups).not.toHaveBeenCalled()
  })

  it("현재 위치로 채운 출발 지점은 주소를 다시 조회하지 않고 그 좌표를 쓴다", async () => {
    const lookups = stubKakao({
      "만남로 1": { documents: [{ x: "127.0276", y: "37.4979" }] },
    })
    const here = { longitude: 126.9345, latitude: 37.5285 }

    expect(
      await routeFinder.locate({ ...from, coordinates: here }, to),
    ).toEqual({
      ok: true,
      from: here,
      to: { longitude: 127.0276, latitude: 37.4979 },
    })
    expect(lookups).toHaveBeenCalledTimes(1)
  })
})
