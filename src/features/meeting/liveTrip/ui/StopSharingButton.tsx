"use client"

import { useState } from "react"

import { Button, pinnedToBottom } from "@/shared/ui/Button"
import { Modal } from "@/shared/ui/Modal"
import { SubmitButton } from "@/shared/ui/SubmitButton"

import { stopLiveTrip } from "../liveTripActions"

type StopSharingButtonProps = {
  meetingId: string
}

/**
 * 가는 중을 직접 끝낸다. 끄면 이 약속에서는 다시 출발하지 못하므로 한 번 더 묻는다 —
 * 실수로 끄는 일만 막는다.
 */
export function StopSharingButton({ meetingId }: StopSharingButtonProps) {
  const [asking, setAsking] = useState(false)
  /** 끄기를 보낸 뒤. 끝나면 공유 화면으로 옮겨 가므로 되돌리지 않는다. */
  const [stopping, setStopping] = useState(false)

  /** 보낸 뒤에는 물리지 못한다. 창이 닫히면 끄지 않은 것으로 보인다. */
  function keepSharing() {
    if (!stopping) setAsking(false)
  }

  return (
    <>
      <Button
        type="button"
        theme="blue"
        className={pinnedToBottom}
        onClick={() => setAsking(true)}
      >
        공유 끄기
      </Button>

      {asking && (
        <Modal
          onClose={keepSharing}
          className="flex w-[343px] max-w-[calc(100%-32px)] flex-col gap-[8px] rounded-[20px] px-[24px] py-[24px]"
        >
          <p className="text-center font-title text-xl font-bold leading-xl text-ink">
            공유를 끌까요?
          </p>
          <p className="mb-[12px] break-keep text-center text-[16px] leading-l text-muted">
            끄면 이 약속에서는 다시 출발할 수 없어요.
          </p>
          <form action={stopLiveTrip} onSubmit={() => setStopping(true)}>
            <input type="hidden" name="meetingId" value={meetingId} />
            <SubmitButton theme="blue" className="w-full">
              끄기
            </SubmitButton>
          </form>
          <button
            type="button"
            className="flex h-[48px] w-full items-center justify-center text-[16px] text-muted underline underline-offset-4 disabled:opacity-40"
            disabled={stopping}
            onClick={keepSharing}
          >
            계속 공유하기
          </button>
        </Modal>
      )}
    </>
  )
}
