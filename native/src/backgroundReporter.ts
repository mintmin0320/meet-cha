import type { BridgeCoordinates } from "@meet-cha/bridge"

import type { KeptTicket } from "./reportTicketKeeper"

/**
 * 화면이 꺼진 동안 앱이 올리기 표로 위치를 서버에 직접 올린다.
 *   · 추적은 **표가 있고 「항상 허용」인 동안에만** 켠다. 둘 중 하나라도 없어지면 끈다
 *   · 앱이 앞에 떠 있으면 올리지 않는다 — 그때는 웹이 올린다
 *   · 한 번에 하나씩 올리고, 그 사이 온 것은 가장 나중 것만 남긴다
 *   · 끝났다는 답이나 막힌 표라는 답을 받으면 표를 버리고 추적을 끈다
 *   · 서버에 닿지 못했으면 잠시 뒤 다시 올린다 — 만날 곳에 선 채 그 한 번이 실패해도 도착해야 한다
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

/** 닿지 못했을 때 다시 올리기까지 */
export const RETRY_MS = 10_000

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
  setTimer(run: () => void, delayMs: number): unknown
  clearTimer(timer: unknown): void
}

export type BackgroundReporter = {
  /** 표나 권한이 바뀌었을 수 있다. 추적을 거기 맞춘다 */
  match(): Promise<void>
  /** 앱이 앞으로 왔다. 추적을 맞추고, 표가 없으면 웹에 달라고 한다 */
  cameToFront(): Promise<void>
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
  setTimer,
  clearTimer,
}: ReporterPort): BackgroundReporter {
  let waiting: MeasuredLocation | null = null
  let sending: Promise<void> | null = null
  let timer: unknown = null
  let matching: Promise<void> = Promise.resolve()

  function forgetWaiting() {
    waiting = null
    if (timer !== null) clearTimer(timer)
    timer = null
  }

  /** 켜고 끄기가 엇갈리지 않게 한 번에 하나씩 맞춘다 */
  function match(): Promise<void> {
    matching = matching
      .then(async () => {
        const wanted = (await tickets.current()) !== null && (await isAllowed())
        const on = await tracking.isOn()
        if (wanted && !on) await tracking.start()
        if (!wanted) forgetWaiting()
        if (!wanted && on) await tracking.stop()
      })
      // 켜지 못하면 화면이 켜진 동안만 올라간다. 앱이 앞으로 오면 다시 맞춘다.
      .catch(() => {})
    return matching
  }

  async function sendWaiting() {
    while (waiting && !isInFront()) {
      const kept = await tickets.current()
      if (!kept) {
        await match()
        return
      }
      const location: MeasuredLocation = waiting
      waiting = null

      let answer: UploadAnswer
      try {
        answer = await upload(kept, location)
      } catch {
        // 그 사이 더 나중 것이 왔으면 그것을 올린다.
        waiting ??= location
        timer ??= setTimer(() => {
          timer = null
          void send()
        }, RETRY_MS)
        return
      }
      if (answer === "over" || answer === "badTicket") {
        await tickets.discard(kept)
        await match()
        if (answer === "badTicket" && !(await tickets.current())) askForTicket()
      }
    }
    // 앞으로 나왔다. 여기서부터는 웹이 올린다.
    if (isInFront()) forgetWaiting()
  }

  function send(): Promise<void> {
    sending ??= sendWaiting().finally(() => {
      sending = null
    })
    return sending
  }

  return {
    match,
    async cameToFront() {
      await match()
      if (!(await tickets.current())) askForTicket()
    },
    async located(locations) {
      for (const location of locations)
        if (!waiting || location.measuredAt > waiting.measuredAt)
          waiting = location
      // 다시 올리기를 기다리던 중이면 새 위치로 지금 해 본다.
      if (timer !== null) clearTimer(timer)
      timer = null
      await send()
    },
  }
}
