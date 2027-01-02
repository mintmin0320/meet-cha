import "server-only"

import { hashToken } from "../secretToken"

/**
 * 올리기 표(reportTicket) — 화면이 꺼진 동안 앱이 위치를 올릴 때 내는 증명.
 *
 * 앱은 자리 쿠키를 읽지 못한다. 자리의 증명을 넘기면 새었을 때 약속을 통째로 잃으므로,
 * **그 약속의 위치를 올리는 것 하나만** 되는 표를 따로 준다. 가는 중에 다시 받으면 옛 표는 쓸 수 없다.
 */

/** 요청 머리말 `Authorization: Bearer <표>` 에서 표를 읽는다. 주소에 싣지 않는다 — 주소는 기록에 남는다. */
export function readReportTicket(authorization: string | null): string | null {
  return authorization?.match(/^Bearer ([\w-]+)$/i)?.[1] ?? null
}

/**
 * 이 표가 그 약속의 표인가. `savedHash` 는 **올리려는 약속**에 저장된 것이다 —
 * 다른 약속의 표, 고쳐 쓴 표, 다시 받기 전의 옛 표가 모두 여기서 걸린다.
 */
export function matchesReportTicket(
  ticket: string | null,
  savedHash: string | null,
): boolean {
  if (!ticket || !savedHash) return false
  return hashToken(ticket) === savedHash
}
