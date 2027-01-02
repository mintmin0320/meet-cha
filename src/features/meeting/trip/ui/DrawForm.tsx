import { SubmitButton } from "@/shared/ui/SubmitButton"

import { drawTripGacha } from "../tripActions"

import { aboveCapsules } from "./CapsuleRow"

/** 받는 사람이 뽑는 버튼. 캡슐 더미(`CapsulePile`) 위에 놓는다. */
export function DrawForm({ meetingId }: { meetingId: string }) {
  return (
    <form action={drawTripGacha}>
      <input type="hidden" name="meetingId" value={meetingId} />
      <SubmitButton theme="yellow" className={aboveCapsules}>
        뽑아서 갚기
      </SubmitButton>
    </form>
  )
}
