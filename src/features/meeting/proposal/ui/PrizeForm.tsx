"use client"

import { useActionState } from "react"

import { PRIZE_MAX_LENGTH } from "../../gacha/gacha"
import type { ProposalResult } from "../../meeting"
import { setPrize } from "../../meetingActions"

type PrizeFormProps = {
  meetingId: string
  proposalId: string
}

const initialResult: ProposalResult = { error: null }

/** 더 멀리 가는 쪽이 뽑기에 넣을 조건을 적는다. */
export function PrizeForm({ meetingId, proposalId }: PrizeFormProps) {
  const [result, formAction, pending] = useActionState(setPrize, initialResult)

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="meetingId" value={meetingId} />
      <input type="hidden" name="proposalId" value={proposalId} />
      <input
        type="text"
        name="prize"
        required
        maxLength={PRIZE_MAX_LENGTH}
        placeholder="예: 저녁은 네가 사기"
        aria-label="뽑기에 넣을 조건"
        className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-neutral-900 px-3 py-3 text-sm text-white disabled:opacity-50"
      >
        뽑기에 넣기
      </button>
      <p aria-live="polite" className="min-h-4 text-xs text-red-600">
        {result.error}
      </p>
    </form>
  )
}
