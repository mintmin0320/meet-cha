import type { MeasuredLocation, UploadAnswer } from "./backgroundReporter"
import type { KeptTicket } from "./reportTicketKeeper"

const TIMEOUT_MS = 15_000

/** 서버의 답을 읽는다. 잠깐의 고장이거나 모르는 답이면 던진다 — 부른 쪽이 다시 올린다. */
export function readAnswer(status: number, body: unknown): UploadAnswer {
  if (status === 401) return "badTicket"
  if (status === 400) return "badLocation"
  if (status !== 200) throw new Error(`위치 올리기 실패 ${status}`)

  const phase =
    typeof body === "object" && body !== null && "phase" in body
      ? body.phase
      : null
  if (phase === "onTheWay") return "onTheWay"
  if (phase === "arrived" || phase === "ended") return "over"
  throw new Error("위치 올리기의 답을 읽지 못했다")
}

/** 올리기 표로 위치 하나를 우리 웹 서버에 올린다. 쿠키는 싣지 않는다 — 표만으로 판정한다. */
export async function uploadLocation(
  webOrigin: string,
  { meetingId, ticket }: KeptTicket,
  location: MeasuredLocation,
): Promise<UploadAnswer> {
  const giveUp = new AbortController()
  const timer = setTimeout(() => giveUp.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(`${webOrigin}/m/${meetingId}/location`, {
      method: "POST",
      credentials: "omit",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ticket}`,
      },
      body: JSON.stringify(location),
      signal: giveUp.signal,
    })
    return readAnswer(response.status, await response.json().catch(() => null))
  } finally {
    clearTimeout(timer)
  }
}
