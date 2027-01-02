"use client"

import toast from "react-hot-toast"

import { copyText } from "@/shared/lib/shareLink"

type MyLinkButtonProps = {
  myLink: string
}

/**
 * 내 링크를 복사해 둔다. 다른 브라우저나 기기에서 이 약속을 열 때 쓴다.
 * 친구에게 보내는 링크가 아니라서 기기의 공유 창을 띄우지 않는다 — 복사만 한다.
 */
export function MyLinkButton({ myLink }: MyLinkButtonProps) {
  async function handleCopy() {
    if (await copyText(myLink)) {
      toast.success("내 링크를 복사했어요. 친구에게는 보내지 마세요!", {
        duration: 8000,
      })
    } else {
      toast.error("복사하지 못했어요.", { duration: 8000 })
    }
  }

  return (
    <button
      type="button"
      className="min-h-[44px] text-sm text-mist underline underline-offset-4"
      data-my-link={myLink}
      onClick={handleCopy}
    >
      다른 기기에서 열 내 링크
    </button>
  )
}
