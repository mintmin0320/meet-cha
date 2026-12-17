"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

type AutoRefreshProps = {
  intervalSeconds?: number
}

/**
 * 화면을 주기적으로 서버에서 다시 받아 온다. 상대가 한 일이 새로고침 없이 보이게 하는 가장 단순한 방법.
 * 적고 있던 입력이나 열어 둔 위젯은 그대로 남는다. 탭이 가려져 있으면 쉰다.
 */
export function AutoRefresh({ intervalSeconds = 4 }: AutoRefreshProps) {
  const router = useRouter()

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh()
    }, intervalSeconds * 1000)
    return () => clearInterval(timer)
  }, [router, intervalSeconds])

  return null
}
