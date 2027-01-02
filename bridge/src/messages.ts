/**
 * 웹과 앱 껍데기가 주고받는 메시지의 약속. **양쪽이 이 파일 하나를 본다** —
 * 웹은 앱 폴더를, 앱은 웹의 `src/` 를 끌어 쓰지 않는다.
 *
 * 메시지는 글자(JSON)로 건너간다. 건너온 것은 받는 쪽이 모양을 다시 본다 —
 * 웹은 언제든 새로 배포되고 앱은 깔린 판 그대로라, 둘의 판이 어긋날 수 있다.
 * 모르는 메시지는 버린다. 화면이 죽지 않는다.
 */

/** 지도 위의 한 점. */
export type BridgeCoordinates = {
  longitude: number
  latitude: number
}

/** 기기가 위치에 대해 전하는 소식 하나. 웹의 위치 저장소가 받는 모양과 같다. */
export type BridgeLocationReading =
  | {
      kind: "fix"
      fix: { coordinates: BridgeCoordinates; accuracyMeters: number }
    }
  /** 사용자가 권한을 거절했다 */
  | { kind: "denied" }
  /** 기기가 위치를 주지 못한다 */
  | { kind: "unavailable" }

/**
 * 화면이 꺼진 동안에도 위치를 읽어도 되는가(기기의 「항상 허용」).
 *   · `askable` — 아직 묻지 않았다. 단, 앱이 새로 뜨면 이미 물었던 것도 이렇게 온다(iOS 가 구분해 주지 않는다)
 */
export type BridgeBackgroundPermission = "granted" | "askable" | "denied"

/** 웹이 앱에 보내는 것. */
export type WebMessage =
  /** 위치를 쓰는 화면이 생겼다. 추적을 열고 소식을 보내 달라 */
  | { type: "location.watch" }
  /** 위치를 쓰는 화면이 하나도 없다. 추적을 닫아 달라 */
  | { type: "location.unwatch" }
  /** 가는 중이다. 화면이 꺼진 동안 이 약속의 위치를 올릴 표를 가지고 있어 달라 — 먼저 준 것은 버린다 */
  | { type: "reportTicket.keep"; meetingId: string; ticket: string }
  /** 그 약속의 가는 중이 끝났다. 표를 지워 달라 */
  | { type: "reportTicket.drop"; meetingId: string }
  /** 「항상 허용」인지 알려 달라. 묻지는 않는다 */
  | { type: "backgroundPermission.check" }
  /** 이 상태를 쓰는 화면이 하나도 없다. 더 알리지 않아도 된다 */
  | { type: "backgroundPermission.unwatch" }
  /** 「항상 허용」을 물어 달라. 까닭을 알린 뒤에만 보낸다 */
  | { type: "backgroundPermission.ask" }
  /** 기기의 설정에서 이 앱의 자리를 열어 달라 */
  | { type: "backgroundPermission.openSettings" }

/** 앱이 웹에 보내는 것. */
export type NativeMessage =
  | { type: "location.reading"; reading: BridgeLocationReading }
  | {
      type: "backgroundPermission.state"
      permission: BridgeBackgroundPermission
    }
  /** 올리기 표가 없다(막혀서 버렸다). 가는 중이면 새로 달라 */
  | { type: "reportTicket.missing" }

/**
 * 앱이 웹에 메시지를 건넬 때 웹의 창에 일으키는 사건의 이름.
 * 화면 안의 다른 출처 틀(주소 검색 창)은 이 사건을 일으킬 수 없다 — 틀이 보내는 `message` 와 섞이지 않는다.
 */
export const NATIVE_EVENT = "meetcha:native"

export function writeMessage(message: WebMessage | NativeMessage): string {
  return JSON.stringify(message)
}

function parse(raw: unknown): Record<string, unknown> | null {
  if (typeof raw !== "string") return null
  try {
    const value: unknown = JSON.parse(raw)
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

/** 약속 번호나 표로 쓸 수 있는 글자인가. 앱은 이 값으로 주소와 요청 머리말을 만든다. */
function isToken(value: unknown): value is string {
  return typeof value === "string" && /^[\w-]{1,128}$/.test(value)
}

/** 웹이 보낸 글자를 메시지로 읽는다. 모르는 것이면 null. */
export function readWebMessage(raw: unknown): WebMessage | null {
  const value = parse(raw)
  if (!value) return null

  if (value.type === "location.watch") return { type: "location.watch" }
  if (value.type === "location.unwatch") return { type: "location.unwatch" }

  if (
    value.type === "backgroundPermission.check" ||
    value.type === "backgroundPermission.unwatch" ||
    value.type === "backgroundPermission.ask" ||
    value.type === "backgroundPermission.openSettings"
  )
    return { type: value.type }

  const { meetingId, ticket } = value
  if (!isToken(meetingId)) return null
  if (value.type === "reportTicket.drop")
    return { type: "reportTicket.drop", meetingId }
  if (value.type === "reportTicket.keep" && isToken(ticket))
    return { type: "reportTicket.keep", meetingId, ticket }
  return null
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function readCoordinates(value: unknown): BridgeCoordinates | null {
  if (!isObject(value)) return null
  const { longitude, latitude } = value
  if (typeof longitude !== "number" || typeof latitude !== "number") return null
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null
  if (Math.abs(longitude) > 180 || Math.abs(latitude) > 90) return null
  return { longitude, latitude }
}

function readLocationReading(value: unknown): BridgeLocationReading | null {
  if (!isObject(value)) return null
  if (value.kind === "denied") return { kind: "denied" }
  if (value.kind === "unavailable") return { kind: "unavailable" }
  if (value.kind !== "fix" || !isObject(value.fix)) return null

  const coordinates = readCoordinates(value.fix.coordinates)
  const { accuracyMeters } = value.fix
  if (!coordinates) return null
  if (typeof accuracyMeters !== "number") return null
  if (!Number.isFinite(accuracyMeters) || accuracyMeters < 0) return null

  return { kind: "fix", fix: { coordinates, accuracyMeters } }
}

/** 앱이 보낸 글자를 메시지로 읽는다. 모르는 것이거나 모양이 틀리면 null. */
export function readNativeMessage(raw: unknown): NativeMessage | null {
  const value = parse(raw)
  if (!value) return null

  if (value.type === "backgroundPermission.state") {
    const { permission } = value
    return permission === "granted" ||
      permission === "askable" ||
      permission === "denied"
      ? { type: "backgroundPermission.state", permission }
      : null
  }
  if (value.type === "reportTicket.missing")
    return { type: "reportTicket.missing" }
  if (value.type !== "location.reading") return null

  const reading = readLocationReading(value.reading)
  return reading ? { type: "location.reading", reading } : null
}
