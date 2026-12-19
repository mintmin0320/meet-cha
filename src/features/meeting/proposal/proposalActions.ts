"use server"

import { refresh } from "next/cache"

import { checkPrize, PRIZE_MAX_LENGTH, type PrizeCheck } from "../gacha/gacha"
import { drawCapsule } from "../gacha/gachaDraw"
import {
  checkPlaceAddress,
  checkPlaceLabel,
  isProposalKind,
  isProposalOpen,
  PLACE_LABEL_MAX_LENGTH,
  type PlaceLabelCheck,
  type ProposalResult,
} from "../meeting"
import { meetingStore } from "../meetingStore"
import { readSeatToken } from "../participantSession"
import { judgeProposal } from "./burden"
import { burdenMeasurer } from "./burdenMeasurer"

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

  // 저장소 조회는 Next 캐시를 거치지 않아(매번 DB 에서 새로 읽는다) 무효화할 캐시가 없다.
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
