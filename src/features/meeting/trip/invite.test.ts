import { describe, expect, it } from "vitest"

import type { Meeting } from "../meeting"

import { inviteMessage, invitePreview, readInvite, type Invite } from "./invite"

const invite: Invite = {
  durationMinutes: 102,
  fareWon: 6200,
  transferCount: 2,
  note: "나 진짜 간다? 딱 기다려",
}

function meetingWith(note: string | null): Meeting {
  return {
    id: "m1",
    participants: [
      { id: "p1", departure: { label: "서울 중구 세종대로 110" } },
    ],
    proposals: [
      {
        id: "s1",
        place: { label: "서울 강남구 강남대로 396" },
        gacha: {
          prize: "비밀 조건",
          draw: { capsule: "mint", prize: "비밀 조건" },
        },
      },
    ],
    trip: {
      travelerId: "p1",
      proposalId: "s1",
      routes: [
        {
          id: "r1",
          transports: ["subway"],
          durationMinutes: 102,
          fareWon: 6200,
          transferCount: 2,
          isBest: true,
        },
      ],
      selectedRouteId: "r1",
      note,
    },
  } as unknown as Meeting
}

describe("초대에 실리는 것", () => {
  it("보낼 준비를 마치면 고른 경로의 부담과 한마디가 실린다", () => {
    expect(readInvite(meetingWith(invite.note))).toEqual(invite)
  })

  it("장소와 걸린 조건은 싣지 않는다", () => {
    const sent = JSON.stringify(readInvite(meetingWith(invite.note)))
    expect(sent).not.toMatch(/세종대로|강남대로|비밀 조건/)
  })

  it("한마디를 아직 안 적었거나 없는 약속이면 초대가 없다", () => {
    expect(readInvite(meetingWith(null))).toBeNull()
    expect(readInvite(null)).toBeNull()
  })
})

describe("초대의 말", () => {
  it("미리보기 제목은 걸리는 시간을 말한다", () => {
    expect(invitePreview(invite).title).toBe("친구가 1시간 42분 걸려서 와요")
  })

  it("메시지는 한마디 다음에 부담을 붙인다", () => {
    expect(inviteMessage(invite)).toBe(
      "나 진짜 간다? 딱 기다려\n1시간 42분, 환승 2번 하고 갈 거야",
    )
  })

  it("갈아타지 않으면 환승을 말하지 않는다", () => {
    expect(
      inviteMessage({ ...invite, durationMinutes: 38, transferCount: 0 }),
    ).toBe("나 진짜 간다? 딱 기다려\n38분 걸려서 갈 거야")
  })
})
