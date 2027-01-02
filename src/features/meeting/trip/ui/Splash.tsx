"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

const SPLASH_SECONDS = 3

/** 첫 화면. 잠깐 이름을 보여 주고 시작 화면으로 넘긴다. */
export function Splash() {
  const router = useRouter()

  useEffect(() => {
    const timer = setTimeout(
      () => router.replace("/address-search"),
      SPLASH_SECONDS * 1000,
    )
    return () => clearTimeout(timer)
  }, [router])

  return (
    <main className="flex h-dvh justify-center bg-blue01">
      <h1 className="animate-pulse-grow pt-[320px] text-[44px] font-bold text-white">
        밋챠
      </h1>
    </main>
  )
}
