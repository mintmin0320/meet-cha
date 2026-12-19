import { describe, expect, it } from "vitest"

import { readOdsayRoutes, ROUTE_CANDIDATE_COUNT } from "./odsayRoute"

/**
 * 아래 응답은 실제 ODsay 응답(2026-12-19)에서 이 규칙이 읽는 필드만 남긴 것이다.
 * 구간의 trafficType: 1 지하철 · 2 버스 · 3 걷기 · 4 열차 · 5 고속버스 · 6 시외버스 · 7 항공.
 */

const walk = { trafficType: 3 }
const subway = { trafficType: 1 }
const bus = { trafficType: 2 }

function cityPath(
  totalTime: number,
  payment: number,
  subPath: { trafficType: number }[],
) {
  return { pathType: 1, info: { totalTime, payment }, subPath }
}

function intercityPath(
  totalTime: number,
  totalPayment: number,
  trafficType: number,
) {
  return {
    pathType: 11,
    info: { totalTime, totalPayment, transitCount: 1 },
    subPath: [{ trafficType }],
  }
}

function cityBody(paths: unknown[]) {
  return { result: { searchType: 0, path: paths } }
}

describe("시내 경로를 읽는다", () => {
  it("버스 한 번에 가는 경로는 환승이 없다", () => {
    const reading = readOdsayRoutes(
      cityBody([cityPath(44, 1500, [walk, bus, walk])]),
    )

    expect(reading).toEqual({
      ok: true,
      routes: [
        {
          transports: ["cityBus"],
          durationMinutes: 44,
          fareWon: 1500,
          transferCount: 0,
        },
      ],
    })
  })

  it("지하철을 세 번 타면 환승은 두 번이고, 교통수단은 지하철 하나로 적는다", () => {
    const reading = readOdsayRoutes(
      cityBody([
        cityPath(40, 1650, [walk, subway, walk, subway, walk, subway, walk]),
      ]),
    )

    expect(reading.ok && reading.routes[0]).toMatchObject({
      transports: ["subway"],
      transferCount: 2,
    })
  })

  it("교통수단은 타는 순서대로 적는다", () => {
    const reading = readOdsayRoutes(
      cityBody([cityPath(47, 1650, [walk, subway, walk, bus, walk])]),
    )

    expect(reading.ok && reading.routes[0]).toMatchObject({
      transports: ["subway", "cityBus"],
      transferCount: 1,
    })
  })
})

describe("도시 간 경로를 읽는다", () => {
  it("요금이 다른 자리에 와도 읽고, 열차 한 번이면 환승이 없다", () => {
    const reading = readOdsayRoutes({
      result: { searchType: 1, path: [intercityPath(138, 54400, 4)] },
    })

    expect(reading).toEqual({
      ok: true,
      routes: [
        {
          transports: ["train"],
          durationMinutes: 138,
          fareWon: 54400,
          transferCount: 0,
        },
      ],
    })
  })

  it("고속버스·시외버스·항공을 구분한다", () => {
    const reading = readOdsayRoutes({
      result: {
        searchType: 1,
        path: [
          intercityPath(240, 43300, 5),
          intercityPath(250, 30000, 6),
          intercityPath(65, 100200, 7),
        ],
      },
    })

    expect(
      reading.ok && reading.routes.map((route) => route.transports),
    ).toEqual([["expressBus"], ["intercityBus"], ["air"]])
  })
})

describe("후보를 고른다", () => {
  it("ODsay 가 내놓은 순서대로 앞에서 다섯 개까지만 쓴다", () => {
    const paths = [41, 42, 43, 44, 45, 46, 47].map((minutes) =>
      cityPath(minutes, 1500, [walk, bus, walk]),
    )

    const reading = readOdsayRoutes(cityBody(paths))

    expect(ROUTE_CANDIDATE_COUNT).toBe(5)
    expect(
      reading.ok && reading.routes.map((route) => route.durationMinutes),
    ).toEqual([41, 42, 43, 44, 45])
  })

  it("시간이나 요금을 읽지 못한 경로는 버리고 나머지를 쓴다", () => {
    const reading = readOdsayRoutes(
      cityBody([
        { pathType: 1, info: { totalTime: 30 }, subPath: [bus] },
        cityPath(0, 1500, [bus]),
        cityPath(50, 1500, [walk, bus, walk]),
      ]),
    )

    expect(
      reading.ok && reading.routes.map((route) => route.durationMinutes),
    ).toEqual([50])
  })

  it("모르는 탈것이 섞인 경로는 이름을 잘못 붙이지 않고 내놓지 않는다", () => {
    const reading = readOdsayRoutes(
      cityBody([
        cityPath(30, 1500, [walk, { trafficType: 99 }, walk]),
        cityPath(50, 1500, [walk, bus, walk]),
      ]),
    )

    expect(reading.ok && reading.routes).toHaveLength(1)
  })

  it("걷기만 있는 경로는 대중교통 경로가 아니다", () => {
    expect(readOdsayRoutes(cityBody([cityPath(10, 1500, [walk])]))).toEqual({
      ok: false,
      reason: "noRoute",
    })
  })
})

describe("경로를 못 받았을 때를 가른다", () => {
  it("출발 지점과 만날 곳이 700m 이내면 너무 가깝다고 알린다", () => {
    expect(
      readOdsayRoutes({
        error: { msg: "출, 도착지가 700m이내입니다.", code: "-98" },
      }),
    ).toEqual({ ok: false, reason: "tooClose" })
  })

  it("검색 결과가 없으면 경로가 없다고 알린다", () => {
    expect(
      readOdsayRoutes({ error: [{ code: "-99", message: "검색결과 없음" }] }),
    ).toEqual({ ok: false, reason: "noRoute" })
  })

  it("경로가 하나도 오지 않아도 경로가 없다고 알린다", () => {
    expect(readOdsayRoutes(cityBody([]))).toEqual({
      ok: false,
      reason: "noRoute",
    })
  })

  it("그 밖의 오류(키·한도 등)는 지금 조회할 수 없는 것으로 친다", () => {
    expect(
      readOdsayRoutes({ error: [{ code: "500", message: "서버 오류" }] }),
    ).toEqual({ ok: false, reason: "unavailable" })
  })

  it("알아볼 수 없는 응답도 지금 조회할 수 없는 것으로 친다", () => {
    expect(readOdsayRoutes(null)).toEqual({ ok: false, reason: "unavailable" })
    expect(readOdsayRoutes({ result: {} })).toEqual({
      ok: false,
      reason: "unavailable",
    })
  })
})
