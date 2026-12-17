"use client"

import toast from "react-hot-toast"

import { shareLink } from "@/shared/lib/shareLink"
import { Button, pinnedToBottom } from "@/shared/ui/Button"

type ShareButtonProps = {
  inviteUrl: string
}

/** 초대 링크를 상대에게 넘긴다. 링크에는 약속 번호만 실린다. */
export function ShareButton({ inviteUrl }: ShareButtonProps) {
  async function handleShare() {
    const shared = await shareLink({ title: "뽑기 공유하기", url: inviteUrl })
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
      onClick={handleShare}
    >
      뽑기 공유하기
    </Button>
  )
}
