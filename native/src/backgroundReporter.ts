import type { BridgeCoordinates } from "@meet-cha/bridge"

import type { KeptTicket } from "./reportTicketKeeper"

/**
 * 화면이 꺼진 동안 앱이 올리기 표로 위치를 서버에 직접 올린다.
 *   · 추적은 **표가 있고 「항상 허용」인 동안에만** 켠다. 둘 중 하나라도 없어지면 끈다
 *   · 앱이 앞에 떠 있으면 올리지 않는다 — 그때는 웹이 올린다. 뒤로 가면 마지막 위치를 한 번 올린다.
 *     웹이 올리려다 멈췄을 수 있다. 이미 올라간 것이면 서버가 버린다
 *   · 기기는 쉬지 않고 읽고, 솎는 것은 여기서 한다. 기기에 「움직이면 알려 달라」고 맡기면
 *     멈춰 선 동안 iOS 가 앱을 재울 수 있다
 *   · 움직였거나 흐릿하던 것이 또렷해졌으면 올린다. 멈춰 있어도 이따금 올린다 —
 *     조금 움직여 만날 곳에 닿은 것과, 다른 기기에서 공유를 끈 것을 알아야 한다
 *   · 끝났다는 답이나 막힌 표라는 답을 받으면 표를 버리고 추적을 끈다
 *   · 서버에 닿지 못했으면 잠시 뒤 그때의 가장 나중 위치를 올린다
 *
 * 기기의 기능을 받아서 쓰는 건 기기 없이도 이 규칙을 시험하려는 것이다.
 */
export type MeasuredLocation = {
  coordinates: BridgeCoordinates
  accuracyMeters: number
  /** 기기가 잰 때 (ISO, UTC) */
  measuredAt: string
}

/** 서버의 답: 계속 올린다 / 끝났다 / 막힌 표다 / 이 위치는 못 쓴다. 닿지 못했으면 던진다 */
export type UploadAnswer = "onTheWay" | "over" | "badTicket" | "badLocation"

/** 이만큼 움직이면 올린다. 걸어 보고 정한다(스펙 6단계) */
const MOVED_METERS = 20
/** 올리고 나서 다음에 올리기까지 가장 짧은 사이. 웹과 같다 */
const MIN_INTERVAL_MS = 5_000
/** 멈춰 있어도 이만큼 지나면 올린다 */
export const STILL_INTERVAL_MS = 60_000
/** 닿지 못했을 때 다시 올리기까지 */
export const RETRY_MS = 10_000
/** 서버는 오차가 이보다 크면 도착으로 치지 않는다(웹의 `ROUGH_ACCURACY_METERS`) */
const ROUGH_ACCURACY_METERS = 200

const METERS_PER_DEGREE = 111_320

/** 가까운 두 자리 사이의 거리. 수십 미터를 가르는 데만 쓴다 */
function metersBetween(a: BridgeCoordinates, b: BridgeCoordinates): number {
  const north = (a.latitude - b.latitude) * METERS_PER_DEGREE
  const east =
    (a.longitude - b.longitude) *
    METERS_PER_DEGREE *
    Math.cos((a.latitude * Math.PI) / 180)
  return Math.hypot(north, east)
}

type ReporterPort = {
  tickets: {
    current(): Promise<KeptTicket | null>
    discard(dead: KeptTicket): Promise<void>
  }
  isAllowed(): Promise<boolean>
  isInFront(): boolean
  tracking: {
    isOn(): Promise<boolean>
    start(): Promise<void>
    stop(): Promise<void>
  }
  upload(kept: KeptTicket, location: MeasuredLocation): Promise<UploadAnswer>
  /** 표가 없다고 웹에 알린다 */
  askForTicket(): void
  now(): number
  setTimer(run: () => void, delayMs: number): unknown
  clearTimer(timer: unknown): void
}

export type BackgroundReporter = {
  /** 표나 권한이 바뀌었을 수 있다. 추적을 거기 맞춘다 */
  match(): Promise<void>
  /** 앱이 앞으로 왔다. 추적을 맞추고, 표가 없으면 웹에 달라고 한다 */
  cameToFront(): Promise<void>
  /** 앱이 뒤로 갔다. 여기서부터 앱이 올린다 */
  wentBack(): Promise<void>
  /** 기기가 위치를 읽었다 */
  located(locations: MeasuredLocation[]): Promise<void>
}

export function createBackgroundReporter({
  tickets,
  isAllowed,
  isInFront,
  tracking,
  upload,
  askForTicket,
  now,
  setTimer,
  clearTimer,
}: ReporterPort): BackgroundReporter {
  /** 가장 나중에 잰 것 */
  let latest: MeasuredLocation | null = null
  /** 서버가 답한 마지막 것과 그때 */
  let sent: { location: MeasuredLocation; at: number } | null = null
  /** 솎지 않고 올린다 */
  let mustSend = false
  /** 이때까지는 다시 올리지 않는다 */
  let notBefore = 0
  let sending: Promise<void> | null = null
  let timer: unknown = null
  let matching: Promise<void> = Promise.resolve()

  function forget() {
    latest = null
    sent = null
    mustSend = false
    notBefore = 0
    if (timer !== null) clearTimer(timer)
    timer = null
  }

  const isWanted = async () =>
    (await tickets.current()) !== null && (await isAllowed())

  /** 켜고 끄기가 엇갈리지 않게 한 번에 하나씩 맞춘다 */
  function match(): Promise<void> {
    matching = matching
      .then(async () => {
        const wanted = await isWanted()
        const on = await tracking.isOn()
        if (wanted && !on) await tracking.start()
        if (!wanted) forget()
        if (!wanted && on) await tracking.stop()
      })
      // 표나 권한을 못 읽었으면 그대로 둔다. 켜지 못했으면 화면이 켜진 동안만 올라간다.
      // 앱이 앞으로 오면 다시 맞춘다.
      .catch(() => {})
    return matching
  }

  function isWorthSending(location: MeasuredLocation): boolean {
    if (mustSend || !sent) return true
    // 새로 읽은 것이 없어도 올린다. 답을 들으려는 것이다.
    if (now() - sent.at >= STILL_INTERVAL_MS) return true
    if (location.measuredAt <= sent.location.measuredAt) return false
    const gotSharp =
      sent.location.accuracyMeters > ROUGH_ACCURACY_METERS &&
      location.accuracyMeters <= ROUGH_ACCURACY_METERS
    return (
      gotSharp ||
      metersBetween(location.coordinates, sent.location.coordinates) >=
        MOVED_METERS
    )
  }

  function retryLater() {
    notBefore = now() + RETRY_MS
    sendAt(notBefore)
  }

  function sendAt(time: number) {
    if (timer !== null) clearTimer(timer)
    timer = setTimer(() => {
      timer = null
      void send()
    }, time - now())
  }

  async function sendLatest() {
    while (latest && !isInFront() && isWorthSending(latest)) {
      if (now() < notBefore) {
        sendAt(notBefore)
        return
      }

      let kept: KeptTicket | null
      let location: MeasuredLocation
      let answer: UploadAnswer
      try {
        kept = await tickets.current()
        if (!kept || !(await isAllowed())) {
          await match()
          return
        }
        // 표를 읽는 사이 더 나중 것이 왔거나, 추적을 끄며 다 잊었을 수 있다.
        if (!latest) return
        location = latest
        answer = await upload(kept, location)
      } catch {
        // 서버에 닿지 못했거나 표를 읽지 못했다.
        if (latest) retryLater()
        return
      }

      if (answer === "over" || answer === "badTicket") {
        forget()
        await tickets.discard(kept)
        await match()
        const next = await tickets.current().catch(() => kept)
        if (answer === "badTicket" && !next) askForTicket()
        return
      }
      sent = { location, at: now() }
      mustSend = false
      notBefore = now() + MIN_INTERVAL_MS
    }
    // 멈춰 서면 기기가 새 위치를 주지 않을 수 있다. 그래도 끝났는지 물어야 한다.
    if (latest && sent && !isInFront()) sendAt(sent.at + STILL_INTERVAL_MS)
  }

  function send(): Promise<void> {
    sending ??= sendLatest().finally(() => {
      sending = null
    })
    return sending
  }

  return {
    match,
    async cameToFront() {
      await match()
      // 못 읽은 것은 없는 것이 아니다.
      const missing = await tickets.current().then(
        (kept) => kept === null,
        () => false,
      )
      if (missing) askForTicket()
    },
    async wentBack() {
      mustSend = true
      await send()
    },
    async located(locations) {
      for (const location of locations)
        if (!latest || location.measuredAt > latest.measuredAt)
          latest = location
      await send()
    },
  }
}
