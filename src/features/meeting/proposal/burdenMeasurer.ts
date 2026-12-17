import "server-only"

import type { BurdenMeasurer } from "./burden"

/**
 * 부담을 재는 수단 — **지금은 임시 계산이다. 실제 거리가 아니다.**
 *
 * 화면과 흐름을 먼저 세우려고, 주소 두 개로부터 **늘 같은 값이 나오는 가짜 소요 시간**을
 * 만든다(주소가 같으면 0분). 지도와는 아무 상관이 없다.
 * 주소를 좌표로 바꾸고(#11) 경로를 조회하는(#13) 연동이 붙으면 이 파일만 갈아끼운다.
 * 그때 `BURDEN_IS_PROVISIONAL` 을 false 로 내리면 화면의 임시 표시도 같이 사라진다.
 */
export const BURDEN_IS_PROVISIONAL = true

const MIN_MINUTES = 10
const MAX_MINUTES = 90

function hash(text: string): number {
  let value = 0
  for (const char of text) value = (value * 31 + char.codePointAt(0)!) >>> 0
  return value
}

export const burdenMeasurer: BurdenMeasurer = {
  async measure(from, to) {
    if (!from.roadAddress || !to.roadAddress) return null
    if (from.roadAddress === to.roadAddress) return { durationMinutes: 0 }

    const spread = MAX_MINUTES - MIN_MINUTES + 1
    return {
      durationMinutes:
        MIN_MINUTES + (hash(`${from.roadAddress}→${to.roadAddress}`) % spread),
    }
  },
}
