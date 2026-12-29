import { describe, expect, it } from "vitest"

import type { Gacha } from "../gacha/gacha"
import type { Meeting } from "../meeting"
import {
  NOTE_MAX_LENGTH,
  checkNote,
  markBestRoute,
  selectedRoute,
  tripDrawView,
  tripResultView,
  tripStep,
  tripStepPath,
  type Trip,
} from "./trip"

const routes = markBestRoute([
  {
    id: "a",
    transports: ["subway"],
    durationMinutes: 90,
    fareWon: 3000,
    transferCount: 1,
  },
  {
    id: "b",
    transports: ["train"],
    durationMinutes: 60,
    fareWon: 9000,
    transferCount: 0,
  },
  {
    id: "c",
    transports: ["cityBus"],
    durationMinutes: 60,
    fareWon: 2000,
    transferCount: 2,
  },
])

const trip: Trip = {
  travelerId: "p1",
  proposalId: "pr1",
  routes,
  selectedRouteId: null,
  note: null,
}

const gacha: Gacha = { prizeById: "p1", prize: "밥 사기", draw: null }

const now = new Date("2026-12-27T01:05:00.000Z")

describe("markBestRoute", () => {
  it("가장 빠른 경로 하나에만 표시한다. 같은 시간이면 앞선 것", () => {
    expect(routes.map((route) => route.isBest)).toEqual([false, true, false])
  })
})

describe("selectedRoute", () => {
  it("고른 경로를 돌려주고, 안 골랐거나 없는 번호면 null", () => {
    expect(selectedRoute(trip)).toBeNull()
    expect(selectedRoute({ ...trip, selectedRouteId: "c" })?.id).toBe("c")
    expect(selectedRoute({ ...trip, selectedRouteId: "없음" })).toBeNull()
  })
})

describe("tripStep", () => {
  it("경로 → 조건 → 한마디 → 공유 순으로 나아간다", () => {
    const chosen = { ...trip, selectedRouteId: "b" }

    expect(tripStep(trip, null)).toBe("chooseRoute")
    expect(tripStep(trip, gacha)).toBe("chooseRoute")
    expect(tripStep(chosen, null)).toBe("setPrize")
    expect(tripStep(chosen, gacha)).toBe("writeNote")
    expect(tripStep({ ...chosen, note: "곧 봐" }, gacha)).toBe("share")
  })
})

describe("tripStepPath", () => {
  it("걸음마다 약속 번호 아래의 화면 주소가 있다", () => {
    expect(tripStepPath("m1", "chooseRoute")).toBe("/m/m1/route-choice")
    expect(tripStepPath("m1", "setPrize")).toBe("/m/m1/gacha-create")
    expect(tripStepPath("m1", "writeNote")).toBe("/m/m1/message-choice")
    expect(tripStepPath("m1", "share")).toBe("/m/m1/share")
  })
})

describe("checkNote", () => {
  it("공백을 떼고 받고, 비었거나 상한을 넘으면 거른다", () => {
    expect(checkNote(" 곧 봐 ")).toEqual({ ok: true, note: "곧 봐" })
    expect(checkNote("")).toEqual({ ok: false, reason: "empty" })
    expect(checkNote(undefined)).toEqual({ ok: false, reason: "empty" })
    expect(checkNote("가".repeat(NOTE_MAX_LENGTH)).ok).toBe(true)
    expect(checkNote("가".repeat(NOTE_MAX_LENGTH + 1))).toEqual({
      ok: false,
      reason: "tooLong",
    })
  })
})

describe("받는 사람이 보는 것", () => {
  const home = {
    label: "우리집 앞 골목",
    roadAddress: "서울 마포구 비밀로 12",
    coordinates: { longitude: 126.912345, latitude: 37.554321 },
  }

  function meetingWith(gacha: Gacha | null, note: string | null): Meeting {
    return {
      id: "abc",
      createdAt: "t0",
      participants: [
        { id: "traveler", role: "host", departure: home, joinedAt: "t1" },
        { id: "receiver", role: "guest", departure: null, joinedAt: "t2" },
      ],
      proposals: [
        {
          id: "spot",
          participantId: "traveler",
          kind: "spot",
          place: {
            label: "강남역",
            coordinates: { longitude: 127.0276, latitude: 37.4979 },
          },
          gacha,
          createdAt: "t3",
        },
      ],
      trip: {
        travelerId: "traveler",
        proposalId: "spot",
        routes,
        selectedRouteId: "a",
        note,
      },
      liveTrip: null,
    }
  }

  const prized: Gacha = { prizeById: "traveler", prize: "밥 사기", draw: null }

  it("가는 사람의 출발 지점과 그 좌표는 어디에도 실리지 않는다", () => {
    const sent = JSON.stringify(
      tripDrawView(meetingWith(prized, "딱 기다려"), now),
    )

    for (const secret of [
      home.label,
      home.roadAddress,
      String(home.coordinates.longitude),
      String(home.coordinates.latitude),
    ]) {
      expect(sent).not.toContain(secret)
    }
  })

  it("고른 경로의 시간과 요금, 걸린 조건, 한마디를 본다", () => {
    expect(tripDrawView(meetingWith(prized, "딱 기다려"), now)).toEqual({
      ready: true,
      durationMinutes: 90,
      fareWon: 3000,
      prize: "밥 사기",
      note: "딱 기다려",
      draw: null,
      live: "before",
      remainingMeters: null,
      spot: null,
      travelerAt: null,
      staleMinutes: null,
      elapsedMinutes: null,
    })
  })

  it("가는 사람이 도착하면 걸린 시간을 안다 — 도착하지 못하고 끝났으면 걸린 시간은 없다", () => {
    const arrived = {
      departedAt: "2026-12-27T01:00:00.000Z",
      endedAt: "2026-12-27T01:42:30.000Z",
      endReason: "arrived" as const,
      location: null,
      origin: null,
    }
    const view = tripDrawView(
      { ...meetingWith(prized, "딱 기다려"), liveTrip: arrived },
      now,
    )
    const stoppedView = tripDrawView(
      {
        ...meetingWith(prized, "딱 기다려"),
        liveTrip: { ...arrived, endReason: "stopped" },
      },
      now,
    )

    expect(view?.live).toBe("arrived")
    expect(view?.elapsedMinutes).toBe(42)
    expect(stoppedView?.elapsedMinutes).toBeNull()
  })

  it("가는 사람이 출발하면 오고 있다는 것을, 끄면 끝났다는 것을 안다", () => {
    const departed = {
      departedAt: "t5",
      endedAt: null,
      endReason: null,
      location: null,
      origin: null,
    }

    expect(
      tripDrawView(
        { ...meetingWith(prized, "딱 기다려"), liveTrip: departed },
        now,
      )?.live,
    ).toBe("onTheWay")
    expect(
      tripDrawView(
        {
          ...meetingWith(prized, "딱 기다려"),
          liveTrip: { ...departed, endedAt: "t6", endReason: "stopped" },
        },
        now,
      )?.live,
    ).toBe("ended")
  })

  it("출발한 때와 끝난 때는 받는 사람에게 실리지 않는다", () => {
    const sent = JSON.stringify(
      tripDrawView(
        {
          ...meetingWith(prized, "딱 기다려"),
          liveTrip: {
            departedAt: "출발한때",
            endedAt: "끝난때",
            endReason: "stopped",
            location: null,
            origin: null,
          },
        },
        now,
      ),
    )

    expect(sent).not.toContain("출발한때")
    expect(sent).not.toContain("끝난때")
  })

  it("가는 사람이 준비를 마치기 전에는 조건도 한마디도 보이지 않는다", () => {
    expect(tripDrawView(meetingWith(prized, null), now)).toMatchObject({
      ready: false,
      prize: null,
      note: null,
    })
  })

  it("뽑은 뒤에는 나온 캡슐과 그 내용만 본다", () => {
    const drawn: Gacha = {
      ...prized,
      draw: {
        capsule: "mint",
        prize: "밥 사기",
        drawnById: "receiver",
        drawnAt: "t9",
      },
    }

    expect(tripDrawView(meetingWith(drawn, "딱 기다려"), now)?.draw).toEqual({
      capsule: "mint",
      prize: "밥 사기",
    })
  })

  describe("가는 중에 받는 사람이 보는 것", () => {
    const located = {
      departedAt: "2026-12-27T01:00:00.000Z",
      endedAt: null,
      endReason: null,
      location: {
        coordinates: { longitude: 126.978123, latitude: 37.566123 },
        accuracyMeters: 20,
        measuredAt: "2026-12-27T01:04:50.000Z",
        receivedAt: "2026-12-27T01:04:51.000Z",
      },
      origin: { longitude: 126.971234, latitude: 37.561234 },
    }
    const going = { ...meetingWith(prized, "딱 기다려"), liveTrip: located }

    it("만날 곳까지 남은 거리를 본다", () => {
      const view = tripDrawView(going, now)

      expect(view?.remainingMeters).toBeGreaterThan(8000)
      expect(view?.remainingMeters).toBeLessThan(9500)
      expect(view?.staleMinutes).toBeNull()
    })

    it("만날 곳의 좌표를 본다 — 지도에 올린다", () => {
      expect(tripDrawView(going, now)?.spot).toEqual({
        longitude: 127.0276,
        latitude: 37.4979,
      })
    })

    it("출발한 자리에서 300m 안에 있는 동안은 가는 사람의 좌표가 어디에도 실리지 않는다 — 거리만 나간다", () => {
      const nearOrigin = {
        ...going,
        liveTrip: {
          ...located,
          // 출발한 자리에서 북쪽으로 200m 쯤
          location: {
            ...located.location,
            coordinates: { longitude: 126.971234, latitude: 37.563034 },
          },
        },
      }
      const view = tripDrawView(nearOrigin, now)
      const sent = JSON.stringify(view)

      expect(view?.travelerAt).toBeNull()
      expect(view?.remainingMeters).toBeGreaterThan(8000)
      for (const secret of ["126.971234", "37.563034", "37.561234"]) {
        expect(sent).not.toContain(secret)
      }
    })

    it("300m 를 벗어나면 가는 사람의 좌표를 본다 — 출발한 자리는 그때도 실리지 않는다", () => {
      const view = tripDrawView(going, now)
      const sent = JSON.stringify(view)

      expect(view?.travelerAt).toEqual(located.location.coordinates)
      for (const secret of ["126.971234", "37.561234"]) {
        expect(sent).not.toContain(secret)
      }
    })

    it("위치가 1분 넘게 안 왔으면 마지막으로 확인된 지 몇 분인지 본다", () => {
      const later = new Date("2026-12-27T01:08:00.000Z")

      expect(tripDrawView(going, later)?.staleMinutes).toBe(3)
    })

    it("끝난 뒤에는 남은 거리가 없다", () => {
      const over = {
        ...going,
        liveTrip: {
          ...located,
          endedAt: "2026-12-27T01:06:00.000Z",
          endReason: "stopped" as const,
        },
      }

      expect(tripDrawView(over, now)).toMatchObject({
        live: "ended",
        remainingMeters: null,
        spot: null,
        travelerAt: null,
        staleMinutes: null,
      })
    })
  })

  it("가는 사람이 정해지지 않은 약속에는 뽑는 화면이 없다", () => {
    expect(
      tripDrawView({ ...meetingWith(prized, null), trip: null }, now),
    ).toBeNull()
  })

  describe("자리가 없는 사람이 보는 결과", () => {
    const drawn: Gacha = {
      ...prized,
      draw: {
        capsule: "mint",
        prize: "밥 사기",
        drawnById: "receiver",
        drawnAt: "t9",
      },
    }

    it("뽑힌 약속이면 나온 캡슐과 그 내용을 본다", () => {
      expect(tripResultView(meetingWith(drawn, "딱 기다려"))).toEqual({
        capsule: "mint",
        prize: "밥 사기",
      })
    })

    it("한마디, 걸리는 시간과 요금, 출발 지점, 누가 뽑았는지는 실리지 않는다", () => {
      const sent = JSON.stringify(
        tripResultView(meetingWith(drawn, "딱 기다려")),
      )

      for (const secret of [
        "딱 기다려",
        "90",
        "3000",
        home.label,
        home.roadAddress,
        "receiver",
        "traveler",
      ]) {
        expect(sent).not.toContain(secret)
      }
    })

    it("아직 안 뽑힌 약속에서는 아무것도 보지 못한다", () => {
      expect(tripResultView(meetingWith(prized, "딱 기다려"))).toBeNull()
      expect(tripResultView(meetingWith(null, null))).toBeNull()
    })

    it("가는 사람이 정해지지 않은 약속에서는 아무것도 보지 못한다", () => {
      expect(
        tripResultView({ ...meetingWith(drawn, null), trip: null }),
      ).toBeNull()
    })
  })
})
