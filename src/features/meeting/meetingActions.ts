"use server"

import { refresh } from "next/cache"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import {
  checkPlaceLabel,
  isProposalKind,
  isProposalOpen,
  PLACE_LABEL_MAX_LENGTH,
  type PlaceLabelCheck,
  type ProposalResult,
} from "./meeting"
import { meetingStore } from "./meetingStore"
import { readSeatToken, seatCookie } from "./participantSession"

/**
 * 약속을 만들고, 만든 사람을 첫 자리(host)에 앉힌 뒤 그 약속으로 보낸다.
 * 자리 배정을 클라이언트가 하지 않는다는 원칙이 여기서부터 시작된다.
 */
export async function createMeeting(): Promise<never> {
  const meeting = await meetingStore.create()
  const claim = await meetingStore.claimSeat(meeting.id)

  if (claim.status !== "claimed") {
    // 방금 만든 약속의 첫 자리라 여기 올 수 없다. 오면 저장소 불변식이 깨진 것이다.
    throw new Error(`약속 ${meeting.id} 의 첫 자리를 배정하지 못했다: ${claim.status}`)
  }

  const store = await cookies()
  store.set(seatCookie(meeting.id, claim.participant.token))

  redirect(`/m/${meeting.id}`)
}

/**
 * 장소 한 줄이 반려된 이유를 사람 말로 옮긴다.
 * 판정은 `checkPlaceLabel` 이 하고, 여기는 문구만 안다 — 문구가 바뀌어도 규칙은 안 흔들린다.
 */
const placeLabelError: Record<Extract<PlaceLabelCheck, { ok: false }>["reason"], string> = {
  empty: "장소를 한 줄 적어 주세요.",
  tooLong: `장소는 ${PLACE_LABEL_MAX_LENGTH}자까지 적을 수 있어요.`,
}

/**
 * 제안 하나를 약속 이력에 올린다.
 *
 * **폼이 화면에 떠 있다는 건 권한 근거가 못 된다.** 서버 액션은 그 자체로 POST 엔드포인트라
 * 화면을 거치지 않고도 불릴 수 있다. 그래서 자리 쿠키 → 참가자 확인 → 제안이 열렸는지 →
 * 입력 검사 순으로 **여기서 다시 판정한다.**
 */
export async function submitProposal(
  _previous: ProposalResult,
  formData: FormData,
): Promise<ProposalResult> {
  // 약속 ID 를 `bind` 가 아니라 숨은 필드로 받는다 — Next 16.3.1 에서
  // `useActionState` 와 `bind` 를 함께 쓰면 JS 없는 폼 전송이 무한 루프에 빠진다.
  // 어차피 주소창에 드러나는 값이라 숨겨서 얻을 게 없고, 신원은 아래 자리 쿠키가 판정한다.
  const meetingId = formData.get("meetingId")
  if (typeof meetingId !== "string") {
    return { error: "어느 약속인지 알 수 없어요." }
  }

  const token = await readSeatToken(meetingId)
  const me = token ? await meetingStore.findParticipantByToken(meetingId, token) : null
  if (!me) {
    return { error: "이 약속에 앉은 자리가 없어요. 초대 링크로 다시 들어와 주세요." }
  }

  const meeting = await meetingStore.find(meetingId)
  if (!meeting) return { error: "없는 약속이에요." }
  if (!isProposalOpen(meeting)) {
    return { error: "상대가 아직 들어오지 않았어요." }
  }

  const kind = formData.get("kind")
  if (!isProposalKind(kind)) {
    return { error: "제안 종류가 올바르지 않아요." }
  }

  const place = checkPlaceLabel(formData.get("place"))
  if (!place.ok) {
    return { error: placeLabelError[place.reason] }
  }

  await meetingStore.addProposal(meetingId, {
    participantId: me.id,
    kind,
    place: { label: place.label },
  })

  // 저장소가 Next 캐시 밖(서버 메모리)이라 무효화할 캐시가 없다.
  // 필요한 건 현재 라우트를 다시 렌더해 받는 것뿐이다.
  refresh()
  return { error: null }
}
