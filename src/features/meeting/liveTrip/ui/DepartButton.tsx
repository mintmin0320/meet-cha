"use client"

import { useActionState } from "react"

import { SubmitButton } from "@/shared/ui/SubmitButton"

import type { TripStepResult } from "../../trip/trip"
import { useErrorToast } from "../../ui/useErrorToast"
import { departTrip } from "../liveTripActions"

type DepartButtonProps = {
  meetingId: string
}

const initialResult: TripStepResult = { error: null }

/** 약속 당일에 누른다. 누르는 것이 위치 공유 동의라 누구에게 무엇이 보이는지 바로 위에 적는다. 공유 버튼 바로 위에 놓인다. */
export function DepartButton({ meetingId }: DepartButtonProps) {
  const [result, formAction] = useActionState(departTrip, initialResult)

  useErrorToast(result)

  return (
    <form action={formAction}>
      <input type="hidden" name="meetingId" value={meetingId} />
      <p className="mb-[8px] break-keep text-center text-sm text-mist">
        출발하면 링크를 가진 친구에게 내 위치와 남은 거리가 보여요
      </p>
      <SubmitButton theme="lift" className="w-full">
        지금 출발해요
      </SubmitButton>
    </form>
  )
}
