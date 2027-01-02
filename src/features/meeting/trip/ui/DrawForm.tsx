import { pinnedToBottom } from "@/shared/ui/Button"
import { SubmitButton } from "@/shared/ui/SubmitButton"

import { drawTripGacha } from "../tripActions"

/** 받는 사람이 뽑는 버튼. 뽑는 화면과, 뽑기 전에 친구가 도착했을 때의 도착 화면이 같이 쓴다. */
export function DrawForm({ meetingId }: { meetingId: string }) {
  return (
    <form action={drawTripGacha}>
      <input type="hidden" name="meetingId" value={meetingId} />
      <SubmitButton theme="gradient" className={pinnedToBottom}>
        RANDOM!
      </SubmitButton>
    </form>
  )
}
