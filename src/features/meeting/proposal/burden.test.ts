import { describe, expect, it } from "vitest"

import { judgeProposal, pickFarther, type BurdenMeasurer } from "./burden"
import type { Meeting, Place, Proposal } from "../meeting"

const of = (participantId: string, durationMinutes: number) => ({
  participantId,
  burden: { durationMinutes },
})

describe("pickFarther", () => {
  it("소요 시간이 더 긴 쪽이 더 멀리 가는 쪽이다", () => {
    expect(pickFarther([of("a", 30), of("b", 80)])).toBe("b")
    expect(pickFarther([of("a", 80), of("b", 30)])).toBe("a")
  })

  it("똑같거나 한 사람뿐이면 누구도 아니다", () => {
    expect(pickFarther([of("a", 50), of("b", 50)])).toBeNull()
    expect(pickFarther([of("a", 50)])).toBeNull()
  })
})

describe("judgeProposal", () => {
  const place = (roadAddress: string | null) =>
    ({ label: "곳", roadAddress }) as Place
  const meetingWith = (departures: (Place | null)[]) =>
    ({
      participants: departures.map((departure, index) => ({
        id: `p${index + 1}`,
        departure,
      })),
    }) as unknown as Meeting
  const proposalAt = (roadAddress: string | null) =>
    ({ place: place(roadAddress) }) as Proposal

  const byAddress = (minutes: Record<string, number>): BurdenMeasurer => ({
    measure: async (from) => {
      const value = minutes[from.roadAddress ?? ""]
      return value === undefined ? null : { durationMinutes: value }
    },
  })

  it("두 사람의 출발 지점이 다 정해지지 않았으면 재지 않는다", async () => {
    const measurer = byAddress({})

    expect(
      await judgeProposal(
        meetingWith([place("가")]),
        proposalAt("다"),
        measurer,
      ),
    ).toEqual({ status: "unmeasured", reason: "noDeparture" })
    expect(
      await judgeProposal(
        meetingWith([place("가"), null]),
        proposalAt("다"),
        measurer,
      ),
    ).toEqual({ status: "unmeasured", reason: "noDeparture" })
  })

  it("장소에 주소가 없으면 재지 않는다", async () => {
    expect(
      await judgeProposal(
        meetingWith([place("가"), place("나")]),
        proposalAt(null),
        byAddress({}),
      ),
    ).toEqual({ status: "unmeasured", reason: "noAddress" })
  })

  it("재는 수단이 값을 못 내면 판정하지 않는다", async () => {
    expect(
      await judgeProposal(
        meetingWith([place("가"), place("나")]),
        proposalAt("다"),
        byAddress({ 가: 30 }),
      ),
    ).toEqual({ status: "unmeasured", reason: "noMeasure" })
  })

  it("둘 다 재지면 더 오래 걸리는 쪽을 가린다", async () => {
    expect(
      await judgeProposal(
        meetingWith([place("가"), place("나")]),
        proposalAt("다"),
        byAddress({ 가: 30, 나: 75 }),
      ),
    ).toEqual({
      status: "measured",
      burdens: [of("p1", 30), of("p2", 75)],
      fartherId: "p2",
    })
  })
})
