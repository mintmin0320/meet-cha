"use client"

import { useFormStatus } from "react-dom"

import { Button, pinnedToBottom } from "@/shared/ui/Button"

import { drawTripGacha } from "../tripActions"

function DrawButton() {
  const { pending } = useFormStatus()

  return (
    <Button
      type="submit"
      theme="gradient"
      className={pinnedToBottom}
      disabled={pending}
    >
      RANDOM!
    </Button>
  )
}

/** 받는 사람이 뽑는 버튼. 뽑는 화면과, 뽑기 전에 친구가 도착했을 때의 도착 화면이 같이 쓴다. */
export function DrawForm({ meetingId }: { meetingId: string }) {
  return (
    <form action={drawTripGacha}>
      <input type="hidden" name="meetingId" value={meetingId} />
      <DrawButton />
    </form>
  )
}
