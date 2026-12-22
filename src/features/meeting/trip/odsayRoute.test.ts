import { describe, expect, it } from "vitest"

import {
  readOdsayRoutes,
  readRouteDrafts,
  ROUTE_CANDIDATE_COUNT,
  type RouteDraft,
} from "./odsayRoute"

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

describe("브라우저가 보낸 경로 후보를 다시 본다", () => {
  const draft: RouteDraft = {
    transports: ["subway", "cityBus"],
    durationMinutes: 44,
    fareWon: 1500,
    transferCount: 1,
  }

  it("우리 화면이 읽은 모양 그대로면 받는다", () => {
    expect(readRouteDrafts([draft])).toEqual([draft])
  })

  it("정해진 필드 말고 딸려 온 것(번호·가장 빠름 표시 등)은 버린다 — 그건 서버가 붙인다", () => {
    expect(readRouteDrafts([{ ...draft, id: "x", isBest: true }])).toEqual([
      draft,
    ])
  })

  it("후보가 없거나 다섯 개를 넘으면 받지 않는다", () => {
    expect(readRouteDrafts([])).toBeNull()
    expect(
      readRouteDrafts(Array(ROUTE_CANDIDATE_COUNT + 1).fill(draft)),
    ).toBeNull()
    expect(readRouteDrafts("경로")).toBeNull()
  })

  it("하나라도 어긋나면 나머지도 받지 않는다", () => {
    expect(readRouteDrafts([draft, { ...draft, fareWon: -1 }])).toBeNull()
  })

  it.each([
    ["모르는 탈것", { transports: ["rocket"] }],
    ["같은 탈것을 두 번", { transports: ["subway", "subway"] }],
    ["탈것 없음", { transports: [] }],
    ["0분", { durationMinutes: 0 }],
    ["소수 시간", { durationMinutes: 1.5 }],
    ["글자로 온 요금", { fareWon: "1500" }],
    ["터무니없이 긴 시간", { durationMinutes: 60 * 24 * 30 }],
    ["터무니없이 큰 요금", { fareWon: 100_000_000 }],
    ["탈것 수보다 적은 환승", { transferCount: 0 }],
    ["음수 환승", { transports: ["subway"], transferCount: -1 }],
  ])("%s 은(는) 받지 않는다", (_name, wrong) => {
    expect(readRouteDrafts([{ ...draft, ...wrong }])).toBeNull()
  })
})
