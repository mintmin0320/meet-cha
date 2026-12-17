"use client"

import { startTransition, useActionState, useState } from "react"

import { AddressSearch, type PickedAddress } from "@/shared/ui/AddressSearch"

import type { ProposalResult } from "../../meeting"
import { setDeparture } from "../../meetingActions"

type DepartureFormProps = {
  meetingId: string
  /** 이미 정해 둔 출발 지점이 있으면 「바꾸기」로 읽힌다. */
  hasDeparture: boolean
}

const initialResult: ProposalResult = { error: null }

/** 주소를 고르는 순간 바로 저장한다. 고른 뒤 한 번 더 누르게 할 이유가 없다. */
export function DepartureForm({ meetingId, hasDeparture }: DepartureFormProps) {
  const [result, save, pending] = useActionState(setDeparture, initialResult)
  const [searching, setSearching] = useState(false)

  function handlePick(address: PickedAddress) {
    setSearching(false)

    const formData = new FormData()
    formData.set("meetingId", meetingId)
    formData.set("roadAddress", address.roadAddress)
    formData.set("label", address.label)
    startTransition(() => save(formData))
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => setSearching((open) => !open)}
        className="self-start rounded-md border border-neutral-900 px-3 py-2 text-sm disabled:opacity-50"
      >
        {searching
          ? "닫기"
          : hasDeparture
            ? "출발 지점 바꾸기"
            : "출발 지점 정하기"}
      </button>

      {searching && <AddressSearch onPick={handlePick} />}

      <p aria-live="polite" className="min-h-4 text-xs text-red-600">
        {result.error}
      </p>
    </div>
  )
}
