"use client"

import { useActionState } from "react"

import { pinnedToBottom } from "@/shared/ui/Button"
import { SubmitButton } from "@/shared/ui/SubmitButton"

import type { TripStepResult } from "../../trip/trip"
import { useErrorToast } from "../../ui/useErrorToast"
import { departTrip } from "../liveTripActions"

type DepartButtonProps = {
  meetingId: string
}

const initialResult: TripStepResult = { error: null }

/** 약속 당일에 누른다. 누르는 것이 위치 공유 동의다. 공유 버튼 바로 위에 놓인다. */
export function DepartButton({ meetingId }: DepartButtonProps) {
  const [result, formAction] = useActionState(departTrip, initialResult)

  useErrorToast(result)

  return (
    <form action={formAction}>
      <input type="hidden" name="meetingId" value={meetingId} />
      <SubmitButton theme="mint" className={`${pinnedToBottom} bottom-[68px]`}>
        지금 출발해요
      </SubmitButton>
    </form>
  )
}
