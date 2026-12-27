import { describe, expect, it } from "vitest"

import {
  MEETING_COLUMNS,
  toGacha,
  toMeeting,
  type GachaRow,
  type MeetingRow,
  type PlaceRow,
} from "./meetingRows"

const undrawn: GachaRow = {
  prize_by_id: "p-host",
  prize: "밥 사기",
  drawn_capsule: null,
  drawn_prize: null,
  drawn_by_id: null,
  drawn_at: null,
}

function meetingRow(overrides: Partial<MeetingRow> = {}): MeetingRow {
  return {
    id: "abc",
    created_at: "2026-12-19T00:00:00+00:00",
    participants: [],
    proposals: [],
    trips: null,
    ...overrides,
  }
}

describe("저장된 행을 약속으로 읽는다", () => {
  it("자리 번호가 곧 역할이다 — 0 번이 만든 쪽, 1 번이 초대받은 쪽", () => {
    const meeting = toMeeting(
      meetingRow({
        // 조회는 순서를 보장하지 않는다. 뒤집혀 와도 자리 순서로 세운다.
        participants: [
          { id: "g", seat: 1, departure: null, joined_at: "t2" },
          { id: "h", seat: 0, departure: null, joined_at: "t1" },
        ],
      }),
    )

    expect(
      meeting.participants.map((participant) => [
        participant.id,
        participant.role,
      ]),
    ).toEqual([
      ["h", "host"],
      ["g", "guest"],
    ])
  })

  it("제안은 쌓인 순서대로 이력이 된다", () => {
    const proposal = (id: string, seq: number) => ({
      id,
      seq,
      participant_id: "h",
      kind: "spot" as const,
      place: { label: id },
      created_at: "t",
      gachas: null,
    })

    const meeting = toMeeting(
      meetingRow({ proposals: [proposal("둘째", 8), proposal("첫째", 3)] }),
    )

    expect(meeting.proposals.map((item) => item.id)).toEqual(["첫째", "둘째"])
  })

  it("여정이 없는 약속은 여정이 null 이다", () => {
    expect(toMeeting(meetingRow()).trip).toBeNull()
    expect(toMeeting(meetingRow({ trips: [] })).trip).toBeNull()
  })

  it("여정은 객체로 와도 배열로 와도 같은 것으로 읽는다", () => {
    const trip = {
      traveler_id: "h",
      proposal_id: "p",
      routes: [],
      selected_route_id: null,
      note: null,
    }

    expect(toMeeting(meetingRow({ trips: trip })).trip).toEqual(
      toMeeting(meetingRow({ trips: [trip] })).trip,
    )
  })
})

describe("뽑기를 읽는다", () => {
  it("조건만 걸리고 아직 안 뽑혔으면 결과가 없다", () => {
    expect(toGacha(undrawn)).toEqual({
      prizeById: "p-host",
      prize: "밥 사기",
      draw: null,
    })
  })

  it("뽑혔으면 그 순간의 캡슐·내용물·뽑은 사람·시각이 결과로 남는다", () => {
    expect(
      toGacha({
        ...undrawn,
        drawn_capsule: "orange",
        drawn_prize: "영화 티켓 반띵",
        drawn_by_id: "p-guest",
        drawn_at: "2026-12-19T01:00:00+00:00",
      }).draw,
    ).toEqual({
      capsule: "orange",
      prize: "영화 티켓 반띵",
      drawnById: "p-guest",
      drawnAt: "2026-12-19T01:00:00+00:00",
    })
  })
})

describe("조회하는 칸", () => {
  it("자리 토큰의 해시는 읽어 오지 않는다 — 화면까지 갈 길을 아예 만들지 않는다", () => {
    expect(MEETING_COLUMNS).not.toContain("token")
  })
})

describe("저장된 장소를 읽는다", () => {
  const seoulStation = { longitude: 126.9707, latitude: 37.5547 }

  function spotRow(place: unknown): MeetingRow {
    return meetingRow({
      participants: [
        { id: "h", seat: 0, departure: place as PlaceRow, joined_at: "t1" },
      ],
      proposals: [
        {
          id: "s",
          seq: 1,
          participant_id: "h",
          kind: "spot",
          place: place as PlaceRow,
          created_at: "t2",
        },
      ],
    })
  }

  it("좌표가 없는 옛 약속도 그대로 열린다", () => {
    const meeting = toMeeting(
      spotRow({ label: "서울역", roadAddress: "서울 용산구 한강대로 405" }),
    )

    expect(meeting.participants[0].departure).toEqual({
      label: "서울역",
      roadAddress: "서울 용산구 한강대로 405",
    })
    expect(meeting.proposals[0].place.coordinates).toBeUndefined()
  })

  it("출발 지점과 만날 곳의 좌표가 같이 읽힌다", () => {
    const meeting = toMeeting(
      spotRow({ label: "서울역", coordinates: seoulStation }),
    )

    expect(meeting.participants[0].departure?.coordinates).toEqual(seoulStation)
    expect(meeting.proposals[0].place.coordinates).toEqual(seoulStation)
  })

  it("좌표가 깨져 있으면 좌표만 버리고 장소는 읽는다", () => {
    for (const broken of [
      { longitude: "126.97", latitude: 37.55 },
      { longitude: 126.97 },
      { longitude: 126.97, latitude: 137.55 },
      { longitude: 226.97, latitude: 37.55 },
      { longitude: Number.NaN, latitude: 37.55 },
      "126.97,37.55",
      null,
    ]) {
      const meeting = toMeeting(
        spotRow({ label: "서울역", coordinates: broken }),
      )

      expect(meeting.proposals[0].place).toEqual({ label: "서울역" })
    }
  })
})

describe("약속 당일의 진행을 읽는다", () => {
  it("출발한 적 없는 약속에는 진행이 없다", () => {
    expect(toMeeting(meetingRow()).liveTrip).toBeNull()
    expect(toMeeting(meetingRow({ live_trips: [] })).liveTrip).toBeNull()
  })

  it("가는 중인 약속은 출발한 때만 있고 끝난 때가 없다", () => {
    const row = { departed_at: "t1", ended_at: null, end_reason: null }

    expect(toMeeting(meetingRow({ live_trips: row })).liveTrip).toEqual({
      departedAt: "t1",
      endedAt: null,
      endReason: null,
      location: null,
      origin: null,
    })
    expect(toMeeting(meetingRow({ live_trips: [row] })).liveTrip).toEqual(
      toMeeting(meetingRow({ live_trips: row })).liveTrip,
    )
  })

  it("끝난 약속은 끝난 때와 어떻게 끝났는지가 있다", () => {
    expect(
      toMeeting(
        meetingRow({
          live_trips: {
            departed_at: "t1",
            ended_at: "t2",
            end_reason: "stopped",
          },
        }),
      ).liveTrip,
    ).toMatchObject({ departedAt: "t1", endedAt: "t2", endReason: "stopped" })
  })

  it("끝난 때는 있는데 이유를 모르는 행은 직접 끈 것으로 읽는다 — 가는 중으로 되살리지 않는다", () => {
    expect(
      toMeeting(
        meetingRow({
          live_trips: {
            departed_at: "t1",
            ended_at: "t2",
            end_reason: "모르는 값",
          },
        }),
      ).liveTrip,
    ).toMatchObject({ departedAt: "t1", endedAt: "t2", endReason: "stopped" })
  })

  const tracked = {
    departed_at: "2026-12-27T01:00:00+00:00",
    ended_at: null,
    end_reason: null,
    location: { longitude: 126.978, latitude: 37.566, accuracyMeters: 20 },
    located_at: "2026-12-27T01:00:10+00:00",
    location_received_at: "2026-12-27T01:00:11.5+00:00",
    origin: { longitude: 126.978, latitude: 37.566 },
  }

  it("가는 중에 올라온 최근 위치와 출발한 자리를 읽는다 — 시각은 올라올 때와 같은 모양으로 맞춘다", () => {
    expect(toMeeting(meetingRow({ live_trips: tracked })).liveTrip).toEqual({
      departedAt: "2026-12-27T01:00:00+00:00",
      endedAt: null,
      endReason: null,
      location: {
        coordinates: { longitude: 126.978, latitude: 37.566 },
        accuracyMeters: 20,
        measuredAt: "2026-12-27T01:00:10.000Z",
        receivedAt: "2026-12-27T01:00:11.500Z",
      },
      origin: { longitude: 126.978, latitude: 37.566 },
    })
  })

  it("위치 칸이 생기기 전에 출발한 약속도 읽힌다 — 위치가 없는 것으로", () => {
    const old = { departed_at: "t1", ended_at: null, end_reason: null }

    expect(toMeeting(meetingRow({ live_trips: old })).liveTrip).toMatchObject({
      location: null,
      origin: null,
    })
  })

  it("좌표나 오차, 시각 가운데 하나라도 못 읽으면 위치가 없는 것으로 친다", () => {
    for (const broken of [
      { location: { longitude: 999, latitude: 0, accuracyMeters: 20 } },
      { location: { longitude: 126.978, latitude: 37.566 } },
      { located_at: null },
      { location_received_at: null },
    ]) {
      expect(
        toMeeting(meetingRow({ live_trips: { ...tracked, ...broken } }))
          .liveTrip?.location,
      ).toBeNull()
    }
  })
})
