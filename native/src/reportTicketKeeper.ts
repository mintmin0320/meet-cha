import type { WebMessage } from "@meet-cha/bridge"

/**
 * 웹이 준 올리기 표를 기기에 가지고 있는다. 화면이 꺼진 동안 위치를 올릴 때 이 표를 낸다.
 *   · **한 장만 가진다** — 새로 받으면 먼저 것은 버린다. 가장 최근에 연 가는 중이 지금 가고 있는 약속이다
 *   · 지우라는 말은 그 약속의 표를 가지고 있을 때만 따른다 — 끝난 옛 약속을 열어 봐도 지금 것이 남는다
 *   · 받은 순서대로 한 번에 하나씩 한다 — 늦게 끝난 옛 쓰기가 새 표를 덮지 않는다
 *
 * 기기의 저장소를 받아서 쓰는 건 기기 없이도 이 규칙을 시험하려는 것이다.
 */
export type ReportTicketMessage = Extract<
  WebMessage,
  { type: "reportTicket.keep" | "reportTicket.drop" }
>

export type KeptTicket = { meetingId: string; ticket: string }

/** 글자 하나를 두는 자리 */
type Storage = {
  read(): Promise<string | null>
  write(value: string): Promise<void>
  remove(): Promise<void>
}

export type ReportTicketKeeper = {
  receive(message: ReportTicketMessage): Promise<void>
  /** 지금 가진 표. 앞서 받은 말을 다 따른 뒤의 것이다. 저장소를 읽지 못했으면 던진다 — 없는 것과 다르다 */
  current(): Promise<KeptTicket | null>
  /** 더 쓸 수 없는 표를 버린다. 그 사이 새 표로 바뀌었으면 그대로 둔다 */
  discard(dead: KeptTicket): Promise<void>
}

/** 저장된 글자를 표로 읽는다. 읽히지 않으면 없는 것이다. */
function readKept(saved: string | null): KeptTicket | null {
  if (!saved) return null
  try {
    const value: unknown = JSON.parse(saved)
    if (typeof value !== "object" || value === null) return null
    if (!("meetingId" in value) || !("ticket" in value)) return null
    const { meetingId, ticket } = value
    return typeof meetingId === "string" && typeof ticket === "string"
      ? { meetingId, ticket }
      : null
  } catch {
    return null
  }
}

export function createReportTicketKeeper(storage: Storage): ReportTicketKeeper {
  let last: Promise<unknown> = Promise.resolve()

  function inOrder<T>(work: () => Promise<T>): Promise<T> {
    const done = last.then(work)
    // 저장소가 한 번 실패해도 다음 것은 한다.
    last = done.catch(() => {})
    return done
  }

  async function follow(message: ReportTicketMessage) {
    const { meetingId } = message
    if (message.type === "reportTicket.keep") {
      const kept: KeptTicket = { meetingId, ticket: message.ticket }
      await storage.write(JSON.stringify(kept))
      return
    }
    const kept = readKept(await storage.read())
    if (kept?.meetingId === meetingId) await storage.remove()
  }

  return {
    receive: (message) =>
      // 표를 못 적었으면 화면이 켜진 동안만 올라간다.
      inOrder(() => follow(message)).catch(() => {}),
    current: () => inOrder(async () => readKept(await storage.read())),
    discard: (dead) =>
      inOrder(async () => {
        const kept = readKept(await storage.read())
        if (kept?.ticket === dead.ticket) await storage.remove()
      }).catch(() => {}),
  }
}
