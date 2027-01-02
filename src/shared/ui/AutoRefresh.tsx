"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { createScreenRefresher } from "./screenRefresher"

/** 서버에 닿는지 물어볼 가벼운 파일. 이만큼 기다려도 답이 없으면 닿지 않는 것이다 */
const PROBE_PATH = "/icon.svg"
const PROBE_TIMEOUT_MS = 5_000

type AutoRefreshProps = {
  intervalSeconds?: number
}

/**
 * 화면을 주기적으로 서버에서 다시 받아 온다. 상대가 한 일이 새로고침 없이 보이게 하는 가장 단순한 방법.
 * 적고 있던 입력이나 열어 둔 위젯은 그대로 남는다.
 *   · 가려져 있으면(다른 탭, 꺼진 화면) 쉬고, 다시 보이면 기다리지 않고 바로 받는다
 *   · 서버에 닿지 않으면 보던 화면을 그대로 두고, 닿을 때 받는다(`screenRefresher`)
 */
export function AutoRefresh({ intervalSeconds = 4 }: AutoRefreshProps) {
  const router = useRouter()

  useEffect(() => {
    const refresher = createScreenRefresher({
      isVisible: () => document.visibilityState === "visible",
      reaches: () =>
        fetch(PROBE_PATH, {
          method: "HEAD",
          cache: "no-store",
          signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
        }).then(() => true),
      refresh: () => router.refresh(),
      setTimer: (run, delayMs) => window.setTimeout(run, delayMs),
      clearTimer: (timer) => window.clearTimeout(timer as number),
    })
    const { ask } = refresher
    const timer = setInterval(ask, intervalSeconds * 1000)
    document.addEventListener("visibilitychange", ask)
    window.addEventListener("online", ask)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", ask)
      window.removeEventListener("online", ask)
      refresher.stop()
    }
  }, [router, intervalSeconds])

  return null
}
