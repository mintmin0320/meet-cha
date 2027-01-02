import { beforeEach, describe, expect, it, vi } from "vitest"

import type { Meeting } from "../meeting"
import { meetingStore } from "../meetingStore"

import type { LiveTrip } from "./liveTrip"
import { receiveLocation } from "./locationReceiver"

vi.mock("server-only", () => ({}))
vi.mock("../meetingStore", () => ({
  meetingStore: { recordLocation: vi.fn(), findLiveTrip: vi.fn() },
}))

const onTheWay: LiveTrip = {
  departedAt: "2027-01-02T01:00:00.000Z",
  endedAt: null,
  endReason: null,
  location: null,
  origin: null,
}
const meeting = {
  id: "meeting",
  proposals: [{ id: "spot", place: { label: "만날 곳" } }],
  trip: { proposalId: "spot" },
  liveTrip: onTheWay,
} as unknown as Meeting
const report = {
  coordinates: { longitude: 127, latitude: 37.5 },
  accuracyMeters: 20,
  measuredAt: "2027-01-02T01:10:00.000Z",
}

describe("위치를 받지 않았을 때의 답", () => {
  beforeEach(() => {
    vi.mocked(meetingStore.recordLocation).mockResolvedValue(null)
  })

  it("약속을 읽은 뒤에 다른 데서 끝났으면 끝났다고 답한다 — 앱이 올리기를 멈춘다", async () => {
    vi.mocked(meetingStore.findLiveTrip).mockResolvedValue({
      ...onTheWay,
      endedAt: "2027-01-02T01:10:00.000Z",
      endReason: "arrived",
    })
    expect(await receiveLocation(meeting, report)).toBe("arrived")
  })

  it("더 나중에 잰 위치가 이미 있어 버린 것이면 가는 중이라고 답한다", async () => {
    vi.mocked(meetingStore.findLiveTrip).mockResolvedValue(onTheWay)
    expect(await receiveLocation(meeting, report)).toBe("onTheWay")
  })
})
