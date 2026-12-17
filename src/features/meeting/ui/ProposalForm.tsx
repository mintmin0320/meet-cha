"use client"

import { useActionState } from "react"

import { PLACE_LABEL_MAX_LENGTH, type ProposalResult } from "../meeting"
import { submitProposal } from "../meetingActions"

import { proposalKindLabel } from "./proposalCopy"

type ProposalFormProps = {
  meetingId: string
}

const initialResult: ProposalResult = { error: null }

/**
 * 장소 한 줄을 적고 **어느 쪽으로 낼지는 누르는 버튼이 정한다.**
 * 종류를 따로 고르게 하면 한 번 더 물어야 하는데, 두 갈래뿐이라 버튼이 곧 선택이다.
 */
export function ProposalForm({ meetingId }: ProposalFormProps) {
  const [result, formAction, pending] = useActionState(submitProposal, initialResult)

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="meetingId" value={meetingId} />
      <input
        type="text"
        name="place"
        required
        maxLength={PLACE_LABEL_MAX_LENGTH}
        placeholder="어디로 할까요?"
        aria-label="제안할 장소"
        className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
      />

      <div className="flex gap-2">
        <button
          type="submit"
          name="kind"
          value="reach"
          disabled={pending}
          className="flex-1 rounded-md bg-neutral-900 px-3 py-2 text-sm text-white disabled:opacity-50"
        >
          {proposalKindLabel.reach}
        </button>
        <button
          type="submit"
          name="kind"
          value="spot"
          disabled={pending}
          className="flex-1 rounded-md border border-neutral-900 px-3 py-2 text-sm disabled:opacity-50"
        >
          {proposalKindLabel.spot}
        </button>
      </div>

      <p aria-live="polite" className="min-h-4 text-xs text-red-600">
        {result.error}
      </p>
    </form>
  )
}
