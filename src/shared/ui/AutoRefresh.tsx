"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

type AutoRefreshProps = {
  intervalSeconds?: number
}

/**
 * 화면을 주기적으로 서버에서 다시 받아 온다. 상대가 한 일이 새로고침 없이 보이게 하는 가장 단순한 방법.
 * 적고 있던 입력이나 열어 둔 위젯은 그대로 남는다.
 *   · 가려져 있으면(다른 탭, 꺼진 화면) 쉬고, 다시 보이면 기다리지 않고 바로 받는다
 *   · 인터넷이 끊겨 있으면 받지 않고, 이어지면 바로 받는다 — 끊긴 채로 받으면 Next 가 페이지를
 *     통째로 다시 열다 실패해, 보고 있던 화면까지 사라진다
 */
export function AutoRefresh({ intervalSeconds = 4 }: AutoRefreshProps) {
  const router = useRouter()

  useEffect(() => {
    function refresh() {
      if (document.visibilityState === "visible" && navigator.onLine)
        router.refresh()
    }
    const timer = setInterval(refresh, intervalSeconds * 1000)
    document.addEventListener("visibilitychange", refresh)
    window.addEventListener("online", refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", refresh)
      window.removeEventListener("online", refresh)
    }
  }, [router, intervalSeconds])

  return null
}
