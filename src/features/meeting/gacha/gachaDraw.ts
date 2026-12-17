import "server-only"

import { randomInt } from "node:crypto"

import {
  CAPSULE_COLORS,
  pickCapsule,
  prizeInCapsule,
  type Gacha,
  type GachaDraw,
} from "./gacha"
import { meetingStore } from "../meetingStore"

/**
 * 캡슐 하나를 뽑아 결과를 박는다. **어느 캡슐이 나올지는 서버가 정한다** —
 * 브라우저가 고르게 두면 원하는 캡슐을 골라 보낼 수 있다.
 * 뽑을 자격이 있는지는 부르는 쪽(서버 액션)이 먼저 판정한다.
 */
export async function drawCapsule(input: {
  meetingId: string
  proposalId: string
  gacha: Gacha
  drawnById: string
}): Promise<GachaDraw | null> {
  const capsule = pickCapsule(
    randomInt(CAPSULE_COLORS.length) / CAPSULE_COLORS.length,
  )
  return meetingStore.recordDraw(input.meetingId, input.proposalId, {
    capsule,
    prize: prizeInCapsule(input.gacha, capsule),
    drawnById: input.drawnById,
    drawnAt: new Date().toISOString(),
  })
}
