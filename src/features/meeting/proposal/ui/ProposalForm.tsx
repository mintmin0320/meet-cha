"use client"

import { useActionState, useState } from "react"

import { AddressSearch, type PickedAddress } from "@/shared/ui/AddressSearch"

import { PLACE_LABEL_MAX_LENGTH, type ProposalResult } from "../../meeting"
import { submitProposal } from "../../meetingActions"

import { proposalKindLabel } from "./proposalCopy"

type ProposalFormProps = {
  meetingId: string
}

const initialResult: ProposalResult = { error: null }

/**
 * 장소 한 줄을 적고 **어느 쪽으로 낼지는 누르는 버튼이 정한다.**
 * 종류를 따로 고르게 하면 한 번 더 물어야 하는데, 두 갈래뿐이라 버튼이 곧 선택이다.
 *
 * 주소는 붙여도 되고 안 붙여도 된다. 붙인 장소만 누가 더 멀리 가는지 잴 수 있다.
 */
export function ProposalForm({ meetingId }: ProposalFormProps) {
  const [result, formAction, pending] = useActionState(
    submitProposal,
    initialResult,
  )
  const [searching, setSearching] = useState(false)
  // 고른 주소는 **그때의 폼 결과에 묶어** 둔다. 전송이 끝나 결과가 새로 오면 저절로 비워진다 —
  // 입력 칸이 전송 뒤 비워지는 것과 같은 박자다. 전송을 가로채지 않으므로 폼은 JS 없이도 나간다.
  const [picked, setPicked] = useState<{
    address: PickedAddress
    under: ProposalResult
  } | null>(null)
  const address = picked?.under === result ? picked.address : null

  function handlePick(pickedAddress: PickedAddress) {
    setPicked({ address: pickedAddress, under: result })
    setSearching(false)
  }

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="meetingId" value={meetingId} />
      <input
        type="hidden"
        name="roadAddress"
        value={address?.roadAddress ?? ""}
      />
      <input
        type="text"
        name="place"
        required
        maxLength={PLACE_LABEL_MAX_LENGTH}
        placeholder="어디로 할까요?"
        aria-label="제안할 장소"
        className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
      />

      <div className="flex items-center gap-2 text-xs text-neutral-500">
        <button
          type="button"
          onClick={() => setSearching((open) => !open)}
          className="rounded-md border border-neutral-300 px-2 py-1"
        >
          {searching ? "닫기" : address ? "주소 바꾸기" : "주소 붙이기"}
        </button>
        <span className="break-all">
          {address ? address.label : "주소를 붙이면 거리를 잴 수 있어요"}
        </span>
      </div>

      {searching && <AddressSearch onPick={handlePick} />}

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
