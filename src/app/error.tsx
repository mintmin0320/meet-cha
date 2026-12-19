"use client"

import Link from "next/link"
import { useEffect } from "react"

import { Button } from "@/shared/ui/Button"
import { NoticeScreen, noticeSecondaryStyle } from "@/shared/ui/NoticeScreen"

type ErrorPageProps = {
  error: Error & { digest?: string }
  retry: () => void
}

/**
 * 예상하지 못한 고장이 났을 때 닿는 곳. 저장소가 응답하지 않을 때가 대표적이다.
 * 자세한 내용은 화면에 내보내지 않는다 — 서버 기록과 맞춰 볼 번호만 남긴다.
 */
export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error("화면을 그리지 못했다", error.digest ?? error)
  }, [error])

  return (
    <NoticeScreen
      title="잠깐 문제가 생겼어요"
      description="잠시 뒤에 다시 시도해 주세요."
    >
      <Button theme="blue" onClick={() => retry()}>
        다시 시도
      </Button>
      <Link href="/" className={noticeSecondaryStyle}>
        처음으로
      </Link>
    </NoticeScreen>
  )
}
