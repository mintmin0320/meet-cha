import { pinnedToBottom } from "@/shared/ui/Button"
import { SubmitButton } from "@/shared/ui/SubmitButton"

import { drawTripGacha } from "../tripActions"

import { aboveCapsules } from "./CapsuleRow"

type DrawFormProps = {
  meetingId: string
  /** 영수증 화면에서는 캡슐 더미 위의 노란 버튼, 도착 화면에서는 아래에 붙는 파란 버튼 */
  place: "receipt" | "arrival"
}

/** 받는 사람이 뽑는 버튼. 뽑는 화면과, 뽑기 전에 친구가 도착했을 때의 도착 화면이 같이 쓴다. */
export function DrawForm({ meetingId, place }: DrawFormProps) {
  const onReceipt = place === "receipt"

  return (
    <form action={drawTripGacha}>
      <input type="hidden" name="meetingId" value={meetingId} />
      <SubmitButton
        theme={onReceipt ? "yellow" : "blue"}
        className={onReceipt ? aboveCapsules : pinnedToBottom}
      >
        뽑아서 갚기
      </SubmitButton>
    </form>
  )
}
