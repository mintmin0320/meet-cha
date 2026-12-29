import { describe, expect, it } from "vitest"

import type { Gacha } from "../gacha/gacha"
import type { LiveTrip } from "../liveTrip/liveTrip"
import type { Meeting } from "../meeting"

import { ongoingMeeting } from "./ongoingMeeting"

const prize: Gacha = { prizeById: "traveler", prize: "밥 사기", draw: null }
const drawn: Gacha = {
  ...prize,
  draw: {
    capsule: "mint",
    prize: "밥 사기",
    drawnById: "receiver",
    drawnAt: "t5",
  },
}

const departed: LiveTrip = {
  departedAt: "t6",
  endedAt: null,
  endReason: null,
  location: null,
  origin: null,
}

/** 가는 사람이 정해진 약속. 경로는 골랐고, 조건·한마디·당일 진행은 넣는 대로다. */
function meeting({
  gacha = null as Gacha | null,
  note = null as string | null,
  liveTrip = null as LiveTrip | null,
} = {}): Meeting {
  return {
    id: "abc",
    createdAt: "t0",
    participants: [
      { id: "traveler", role: "host", departure: null, joinedAt: "t1" },
      { id: "receiver", role: "guest", departure: null, joinedAt: "t2" },
    ],
    proposals: [
      {
        id: "spot",
        participantId: "traveler",
        kind: "spot",
        place: { label: "강남역" },
        gacha,
        createdAt: "t3",
      },
    ],
    trip: {
      travelerId: "traveler",
      proposalId: "spot",
      routes: [
        {
          id: "a",
          transports: ["subway"],
          durationMinutes: 40,
          fareWon: 1500,
          transferCount: 0,
          isBest: true,
        },
      ],
      selectedRouteId: "a",
      note,
    },
    liveTrip,
  }
}

const ready = { gacha: prize, note: "늦지 마" }

describe("진행 중인 약속 — 가는 사람", () => {
  it("만날 곳의 이름과 약속 번호가 실린다", () => {
    expect(ongoingMeeting(meeting(), "traveler")).toMatchObject({
      meetingId: "abc",
      place: "강남역",
    })
  })

  it("조건이나 한마디를 아직 안 넣었으면 만드는 중이다", () => {
    expect(ongoingMeeting(meeting(), "traveler")?.status).toBe("making")
    expect(ongoingMeeting(meeting({ gacha: prize }), "traveler")?.status).toBe(
      "making",
    )
  })

  it("보낼 준비를 마쳤고 친구가 아직 안 뽑았으면 뽑기를 기다리는 중이다", () => {
    expect(ongoingMeeting(meeting(ready), "traveler")?.status).toBe(
      "waitingDraw",
    )
  })

  it("친구가 뽑았으면 출발하기 전이다", () => {
    expect(
      ongoingMeeting(meeting({ ...ready, gacha: drawn }), "traveler")?.status,
    ).toBe("beforeDeparture")
  })

  it("출발했으면 가는 중이다 — 뽑기 전에 출발했어도", () => {
    expect(
      ongoingMeeting(meeting({ ...ready, liveTrip: departed }), "traveler")
        ?.status,
    ).toBe("onTheWay")
  })
})

describe("진행 중인 약속 — 받는 사람", () => {
  it("가는 사람이 아직 준비 중이면 그렇게 보인다", () => {
    expect(ongoingMeeting(meeting(), "receiver")?.status).toBe("friendMaking")
  })

  it("준비가 끝났고 아직 안 뽑았으면 뽑을 차례다", () => {
    expect(ongoingMeeting(meeting(ready), "receiver")?.status).toBe("yourDraw")
  })

  it("뽑았으면 친구가 출발하기 전이다", () => {
    expect(
      ongoingMeeting(meeting({ ...ready, gacha: drawn }), "receiver")?.status,
    ).toBe("friendBeforeDeparture")
  })

  it("친구가 출발했으면 오고 있다", () => {
    expect(
      ongoingMeeting(meeting({ ...ready, liveTrip: departed }), "receiver")
        ?.status,
    ).toBe("friendOnTheWay")
  })
})

describe("끝난 약속과 들어갈 화면이 없는 약속", () => {
  it("도착한 약속은 진행 중이 아니다", () => {
    const arrived: LiveTrip = {
      ...departed,
      endedAt: "t7",
      endReason: "arrived",
    }

    expect(
      ongoingMeeting(meeting({ ...ready, liveTrip: arrived }), "traveler"),
    ).toBeNull()
    expect(
      ongoingMeeting(meeting({ ...ready, liveTrip: arrived }), "receiver"),
    ).toBeNull()
  })

  it("공유를 껐거나 시간이 지나 끝난 약속은 진행 중이 아니다", () => {
    for (const endReason of ["stopped", "expired"] as const) {
      const ended: LiveTrip = { ...departed, endedAt: "t7", endReason }

      expect(
        ongoingMeeting(meeting({ ...ready, liveTrip: ended }), "traveler"),
      ).toBeNull()
    }
  })

  it("가는 사람이 정해지지 않은 약속은 보이지 않는다", () => {
    expect(ongoingMeeting({ ...meeting(), trip: null }, "traveler")).toBeNull()
  })
})
