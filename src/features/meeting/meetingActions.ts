"use server"

import { refresh } from "next/cache"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { judgeProposal } from "./proposal/burden"
import { burdenMeasurer } from "./proposal/burdenMeasurer"
import { checkPrize, PRIZE_MAX_LENGTH, type PrizeCheck } from "./gacha/gacha"
import { drawCapsule } from "./gacha/gachaDraw"
import {
  checkPlaceAddress,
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
    throw new Error(
      `약속 ${meeting.id} 의 첫 자리를 배정하지 못했다: ${claim.status}`,
    )
  }

  const store = await cookies()
  store.set(seatCookie(meeting.id, claim.participant.token))

  redirect(`/m/${meeting.id}`)
}

/**
 * 초대 링크를 연 사람을 빈 자리에 앉힌다. **자리 배정은 약속 만들기와 여기, 서버 액션에서만 일어난다.**
 *
 * 링크를 여는 것(GET)만으로는 자리를 주지 않는다 — 메신저 미리보기 수집기처럼
 * 사람이 아닌 방문자가 손님 자리를 먹어 버리기 때문이다. 사람이 눌러서 보낸 요청만 앉힌다.
 */
export async function joinMeeting(formData: FormData): Promise<never> {
  const meetingId = formData.get("meetingId")
  if (typeof meetingId !== "string") redirect("/")

  // 이미 자리가 있는데 다시 누른 경우(두 번 누름·뒤로 가기). 자리를 하나 더 먹지 않는다.
  const token = await readSeatToken(meetingId)
  if (token && (await meetingStore.findParticipantByToken(meetingId, token))) {
    redirect(`/m/${meetingId}`)
  }

  const claim = await meetingStore.claimSeat(meetingId)
  if (claim.status === "full") redirect(`/m/${meetingId}/full`)
  // 없는 약속이면 약속 페이지가 404 를 낸다. 여기서 판정을 겹치지 않는다.
  if (claim.status === "notFound") redirect(`/m/${meetingId}`)

  const cookieStore = await cookies()
  cookieStore.set(seatCookie(meetingId, claim.participant.token))

  redirect(`/m/${meetingId}`)
}

/**
 * 장소 한 줄이 반려된 이유를 사람 말로 옮긴다.
 * 판정은 `checkPlaceLabel` 이 하고, 여기는 문구만 안다 — 문구가 바뀌어도 규칙은 안 흔들린다.
 */
const placeLabelError: Record<
  Extract<PlaceLabelCheck, { ok: false }>["reason"],
  string
> = {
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
  const me = token
    ? await meetingStore.findParticipantByToken(meetingId, token)
    : null
  if (!me) {
    return {
      error: "이 약속에 앉은 자리가 없어요. 초대 링크로 다시 들어와 주세요.",
    }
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

  // 주소는 붙여도 되고 안 붙여도 된다. 붙이려다 모양이 틀린 값이면 조용히 버리지 않고 반려한다.
  const rawAddress = formData.get("roadAddress")
  const hasAddress =
    typeof rawAddress === "string" && rawAddress.trim().length > 0
  const roadAddress = hasAddress ? checkPlaceAddress(rawAddress) : null
  if (hasAddress && !roadAddress) {
    return { error: "주소가 올바르지 않아요. 다시 검색해 주세요." }
  }

  await meetingStore.addProposal(meetingId, {
    participantId: me.id,
    kind,
    place: roadAddress
      ? { label: place.label, roadAddress }
      : { label: place.label },
  })

  // 저장소가 Next 캐시 밖(서버 메모리)이라 무효화할 캐시가 없다.
  // 필요한 건 현재 라우트를 다시 렌더해 받는 것뿐이다.
  refresh()
  return { error: null }
}

/**
 * 내 출발 지점을 정한다. 제안과 달리 **혼자 있을 때도 정할 수 있다** —
 * 상대를 기다리는 동안 해 둘 수 있는 일이다.
 */
export async function setDeparture(
  _previous: ProposalResult,
  formData: FormData,
): Promise<ProposalResult> {
  const meetingId = formData.get("meetingId")
  if (typeof meetingId !== "string") {
    return { error: "어느 약속인지 알 수 없어요." }
  }

  const token = await readSeatToken(meetingId)
  const me = token
    ? await meetingStore.findParticipantByToken(meetingId, token)
    : null
  if (!me) {
    return {
      error: "이 약속에 앉은 자리가 없어요. 초대 링크로 다시 들어와 주세요.",
    }
  }

  const roadAddress = checkPlaceAddress(formData.get("roadAddress"))
  const label = checkPlaceAddress(formData.get("label"))
  if (!roadAddress || !label) {
    return { error: "주소를 검색해서 골라 주세요." }
  }

  await meetingStore.setDeparture(meetingId, me.id, { label, roadAddress })

  refresh()
  return { error: null }
}

const prizeError: Record<Extract<PrizeCheck, { ok: false }>["reason"], string> =
  {
    empty: "뽑기에 넣을 조건을 적어 주세요.",
    tooLong: `조건은 ${PRIZE_MAX_LENGTH}자까지 적을 수 있어요.`,
  }

/** 뽑기 액션 둘이 함께 쓰는 앞단 — 누구인지, 어느 제안인지, 그 제안에서 누가 더 멀리 가는지. */
async function readGachaContext(formData: FormData) {
  const meetingId = formData.get("meetingId")
  const proposalId = formData.get("proposalId")
  if (typeof meetingId !== "string" || typeof proposalId !== "string")
    return null

  const token = await readSeatToken(meetingId)
  const me = token
    ? await meetingStore.findParticipantByToken(meetingId, token)
    : null
  const meeting = await meetingStore.find(meetingId)
  const proposal = meeting?.proposals.find(
    (candidate) => candidate.id === proposalId,
  )
  if (!me || !meeting || !proposal) return null

  // 화면이 "당신이 더 멀리 간다"고 보여 줬다는 건 근거가 못 된다. 여기서 다시 판정한다.
  const verdict = await judgeProposal(meeting, proposal, burdenMeasurer)
  const fartherId = verdict.status === "measured" ? verdict.fartherId : null

  return { meetingId, proposalId, me, proposal, fartherId }
}

/** 더 멀리 가는 쪽이 뽑기에 조건을 건다. 한 번 걸면 바꾸지 못한다. */
export async function setPrize(
  _previous: ProposalResult,
  formData: FormData,
): Promise<ProposalResult> {
  const context = await readGachaContext(formData)
  if (!context) return { error: "이 뽑기를 찾을 수 없어요." }
  if (context.fartherId !== context.me.id) {
    return { error: "조건은 더 멀리 가는 사람이 걸어요." }
  }

  const prize = checkPrize(formData.get("prize"))
  if (!prize.ok) return { error: prizeError[prize.reason] }

  const gacha = await meetingStore.setPrize(
    context.meetingId,
    context.proposalId,
    {
      prizeById: context.me.id,
      prize: prize.prize,
    },
  )
  if (!gacha) return { error: "이미 조건이 걸려 있어요." }

  refresh()
  return { error: null }
}

/** 덜 가는 쪽이 뽑는다. */
export async function drawGacha(formData: FormData): Promise<void> {
  const context = await readGachaContext(formData)
  const gacha = context?.proposal.gacha
  // 조건을 건 본인은 못 뽑는다. 자격이 없으면 아무 일도 일어나지 않고 화면만 다시 그린다.
  if (!context || !gacha || gacha.prizeById === context.me.id) {
    refresh()
    return
  }

  await drawCapsule({
    meetingId: context.meetingId,
    proposalId: context.proposalId,
    gacha,
    drawnById: context.me.id,
  })

  refresh()
}
