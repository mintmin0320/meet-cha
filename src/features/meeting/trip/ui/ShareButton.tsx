"use client"

import { useState } from "react"
import toast from "react-hot-toast"

import { shareLink } from "@/shared/lib/shareLink"
import { Button, pinnedToBottom } from "@/shared/ui/Button"

type ShareButtonProps = {
  inviteUrl: string
  /** 링크와 같이 보낼 말 */
  message: string
}

/** 공유 창이 뜨기를 기다리는 동안 버튼을 잠가 두는 가장 긴 시간. */
const SHARE_LOCK_MS = 3000

/** 초대 링크를 한마디와 같이 상대에게 넘긴다. 링크에는 약속 번호만 실린다. */
export function ShareButton({ inviteUrl, message }: ShareButtonProps) {
  const [sharing, setSharing] = useState(false)

  async function handleShare() {
    setSharing(true)
    // 공유 창이 닫혔다고 알려 주지 않는 기기가 있다. 버튼이 영영 잠기지 않게 잠깐 뒤에는 푼다.
    const unlock = setTimeout(() => setSharing(false), SHARE_LOCK_MS)
    const shared = await shareLink({
      title: "밋챠",
      text: message,
      url: inviteUrl,
    })
    clearTimeout(unlock)
    setSharing(false)
    if (shared) {
      toast.success("친구에게 링크를 공유해 보세요!", { duration: 8000 })
    } else {
      toast.error("링크 공유에 실패했어요.", { duration: 8000 })
    }
  }

  return (
    <Button
      type="button"
      theme="blue"
      className={pinnedToBottom}
      pending={sharing}
      onClick={handleShare}
    >
      뽑기 공유하기
    </Button>
  )
}
