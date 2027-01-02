import { describe, expect, it } from "vitest"

import {
  readNativeMessage,
  readWebMessage,
  writeMessage,
  type NativeMessage,
} from "./messages"

const fix: NativeMessage = {
  type: "location.reading",
  reading: {
    kind: "fix",
    fix: {
      coordinates: { longitude: 126.978, latitude: 37.566 },
      accuracyMeters: 12,
    },
  },
}

describe("웹이 앱에 보내는 메시지", () => {
  it("추적을 열어 달라, 닫아 달라는 말은 건너가서 그대로 읽힌다", () => {
    expect(readWebMessage(writeMessage({ type: "location.watch" }))).toEqual({
      type: "location.watch",
    })
    expect(readWebMessage(writeMessage({ type: "location.unwatch" }))).toEqual({
      type: "location.unwatch",
    })
  })

  it("올리기 표를 가지고 있어 달라, 지워 달라는 말은 건너가서 그대로 읽힌다", () => {
    const keep = {
      type: "reportTicket.keep",
      meetingId: "abc234",
      ticket: "a-b_C1",
    } as const
    const drop = { type: "reportTicket.drop", meetingId: "abc234" } as const

    expect(readWebMessage(writeMessage(keep))).toEqual(keep)
    expect(readWebMessage(writeMessage(drop))).toEqual(drop)
  })

  it("앱이 표가 없다고 하는 말도 그대로 읽힌다", () => {
    const missing = { type: "reportTicket.missing" } as const
    expect(readNativeMessage(writeMessage(missing))).toEqual(missing)
  })

  it("약속 번호나 표가 없거나, 주소와 머리말에 쓸 수 없는 글자가 섞였으면 버린다", () => {
    for (const broken of [
      { type: "reportTicket.keep", meetingId: "abc234" },
      { type: "reportTicket.keep", ticket: "a-b_C1" },
      { type: "reportTicket.keep", meetingId: "../x", ticket: "a-b_C1" },
      { type: "reportTicket.keep", meetingId: "abc234", ticket: "a\nb" },
      { type: "reportTicket.keep", meetingId: "abc234", ticket: "" },
      { type: "reportTicket.drop" },
    ])
      expect(readWebMessage(JSON.stringify(broken))).toBeNull()
  })

  it("모르는 메시지는 버린다 — 웹이 새 판이고 앱이 옛 판이어도 앱이 죽지 않는다", () => {
    expect(readWebMessage(JSON.stringify({ type: "steps.watch" }))).toBeNull()
  })

  it("메시지가 아닌 것은 버린다", () => {
    for (const raw of ["", "location.watch", "[1]", "null", "{", 3, null]) {
      expect(readWebMessage(raw)).toBeNull()
    }
  })

  it("메시지에 딸려 온 다른 값은 싣지 않는다", () => {
    const raw = JSON.stringify({ type: "location.watch", extra: "x" })

    expect(readWebMessage(raw)).toEqual({ type: "location.watch" })
  })
})

describe("앱이 웹에 보내는 메시지", () => {
  it("위치, 거절, 못 씀은 건너가서 그대로 읽힌다", () => {
    const denied: NativeMessage = {
      type: "location.reading",
      reading: { kind: "denied" },
    }
    const unavailable: NativeMessage = {
      type: "location.reading",
      reading: { kind: "unavailable" },
    }

    expect(readNativeMessage(writeMessage(fix))).toEqual(fix)
    expect(readNativeMessage(writeMessage(denied))).toEqual(denied)
    expect(readNativeMessage(writeMessage(unavailable))).toEqual(unavailable)
  })

  it("모르는 메시지는 버린다 — 앱이 새 판이고 웹이 옛 판이어도 화면이 죽지 않는다", () => {
    expect(
      readNativeMessage(JSON.stringify({ type: "steps.count", steps: 10 })),
    ).toBeNull()
  })

  it("좌표가 숫자가 아니거나 지구 밖이면 위치로 받지 않는다", () => {
    const withCoordinates = (coordinates: unknown) =>
      JSON.stringify({
        type: "location.reading",
        reading: { kind: "fix", fix: { coordinates, accuracyMeters: 12 } },
      })

    for (const coordinates of [
      { longitude: "126.978", latitude: 37.566 },
      { longitude: 126.978 },
      { longitude: 200, latitude: 37.566 },
      { longitude: 126.978, latitude: null },
      null,
    ]) {
      expect(readNativeMessage(withCoordinates(coordinates))).toBeNull()
    }
  })

  it("오차가 없거나 음수면 위치로 받지 않는다", () => {
    const withAccuracy = (accuracyMeters: unknown) =>
      JSON.stringify({
        type: "location.reading",
        reading: {
          kind: "fix",
          fix: {
            coordinates: { longitude: 126.978, latitude: 37.566 },
            accuracyMeters,
          },
        },
      })

    for (const accuracy of [undefined, -1, "12", null]) {
      expect(readNativeMessage(withAccuracy(accuracy))).toBeNull()
    }
  })

  it("모르는 소식(kind)은 버린다", () => {
    const raw = JSON.stringify({
      type: "location.reading",
      reading: { kind: "paused" },
    })

    expect(readNativeMessage(raw)).toBeNull()
  })
})

describe("「항상 허용」에 대한 말", () => {
  it("알려 달라, 물어 달라, 설정을 열어 달라는 말은 건너가서 그대로 읽힌다", () => {
    for (const message of [
      { type: "backgroundPermission.check" },
      { type: "backgroundPermission.unwatch" },
      { type: "backgroundPermission.ask" },
      { type: "backgroundPermission.openSettings" },
    ] as const)
      expect(readWebMessage(writeMessage(message))).toEqual(message)
  })

  it("허락·묻기 전·거절은 건너가서 그대로 읽히고, 모르는 답은 버린다", () => {
    for (const permission of ["granted", "askable", "denied"] as const) {
      const message = {
        type: "backgroundPermission.state",
        permission,
      } as const
      expect(readNativeMessage(writeMessage(message))).toEqual(message)
    }
    expect(
      readNativeMessage(
        JSON.stringify({
          type: "backgroundPermission.state",
          permission: "maybe",
        }),
      ),
    ).toBeNull()
  })
})
