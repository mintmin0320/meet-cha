import { describe, expect, it } from "vitest"

import { shownLiveSubject } from "./liveMapSubject"

const both = { traveler: true, spot: true }
const spotOnly = { traveler: false, spot: true }

describe("가는 중의 지도가 비추는 것", () => {
  it("보여 달라고 한 것이 지도에 있으면 그것을 비춘다", () => {
    expect(shownLiveSubject("traveler", both, "wait")).toBe("traveler")
    expect(shownLiveSubject("spot", both, "wait")).toBe("spot")
    expect(shownLiveSubject("spot", both, "showSpot")).toBe("spot")
  })

  it("가는 사람의 화면은 내 위치를 잠깐 놓쳐도 만날 곳으로 넘어가지 않는다 — 보던 곳에서 기다린다", () => {
    expect(shownLiveSubject("traveler", spotOnly, "wait")).toBe("traveler")
  })

  it("받는 사람의 화면은 가는 사람의 점이 가려져 있는 동안 만날 곳을 비춘다", () => {
    expect(shownLiveSubject("traveler", spotOnly, "showSpot")).toBe("spot")
  })

  it("점이 보이기 시작하면 받는 사람의 지도는 점으로 간다", () => {
    expect(shownLiveSubject("traveler", both, "showSpot")).toBe("traveler")
  })

  it("만날 곳의 좌표를 모르면 가는 사람을 비춘다", () => {
    const travelerOnly = { traveler: true, spot: false }

    expect(shownLiveSubject("spot", travelerOnly, "showSpot")).toBe("traveler")
    expect(shownLiveSubject("traveler", travelerOnly, "wait")).toBe("traveler")
  })
})
