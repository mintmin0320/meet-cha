/**
 * 경로 조회의 가짜 응답 — 로컬에서 하루 한도를 쓰지 않으려는 것이다.
 *
 * 모양은 실제 ODsay 응답(2026-12-19)에서 `odsayRoute` 가 읽는 필드만 남긴 것이다.
 * 진짜 응답과 **같은 규칙으로 읽힌다** — 그래서 읽는 규칙이 바뀌면 이 응답도 같이 걸린다.
 * 어디서 어디로 가든 같은 후보 다섯이 나온다.
 *
 * 구간의 trafficType: 1 지하철 · 2 버스 · 3 걷기.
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

export const mockOdsayBody = {
  result: {
    searchType: 0,
    path: [
      cityPath(38, 1550, [walk, subway, walk]),
      cityPath(44, 1500, [walk, bus, walk]),
      cityPath(47, 1650, [walk, subway, walk, bus, walk]),
      cityPath(52, 1650, [walk, bus, walk, subway, walk]),
      cityPath(58, 1750, [walk, subway, walk, subway, walk, subway, walk]),
    ],
  },
}

/** 진짜 조회처럼 조금 기다리게 한다. 찾는 중 화면이 스쳐 지나가지 않고 보인다. */
export const MOCK_DELAY_MS = 700
