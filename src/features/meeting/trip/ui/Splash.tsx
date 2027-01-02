"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { cn } from "@/shared/lib/cn"
import { CapsuleShape } from "@/shared/ui/CapsuleShape"
import { CAPSULES } from "@/shared/ui/capsules"

const SPLASH_SECONDS = 3

/** 첫 화면. 캡슐이 떨어지고, 이름이 열리며 「밋 + 가챠」라는 뜻을 보인 뒤 시작 화면으로 넘어간다. */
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
    <main className="flex h-dvh flex-col items-center justify-center overflow-hidden bg-blue01 px-[16px] pb-[40px] text-center text-white">
      {/* 그림 파일로 두지 않는다 — 내려받는 동안 빈자리만 보인다. */}
      <svg
        width="200"
        height="200"
        viewBox="0 0 1024 1024"
        className="overflow-visible"
        aria-hidden
      >
        {CAPSULES.map((capsule, index) => (
          <g
            key={capsule.bottom}
            className="animate-capsule-drop motion-reduce:animate-none"
            style={{ animationDelay: `${index * 120}ms` }}
          >
            <CapsuleShape {...capsule} />
          </g>
        ))}
      </svg>
      <h1 className="text-[44px] font-bold leading-none">
        <span className="sr-only">밋챠</span>
        {/* 붙어 있던 두 글자가 좌우로 열리고, 그 사이에서 줄인 글자가 나온다. */}
        <span aria-hidden className="flex pb-[32px]">
          <span className="relative animate-split-apart [--from:1em] motion-reduce:animate-none">
            <Letter delayMs={600}>밋</Letter>
            <Meaning>meet</Meaning>
          </span>
          <span className="flex w-[2em] animate-pop-in justify-between pl-[0.25em] text-[#FFD45C] motion-reduce:animate-none">
            <span>+</span>
            <span>가</span>
          </span>
          <span className="relative animate-split-apart [--from:-1em] motion-reduce:animate-none">
            <Letter delayMs={720}>챠</Letter>
            <Meaning className="-ml-[0.5em]">뽑기</Meaning>
          </span>
        </span>
      </h1>
    </main>
  )
}

/** 통통 튀며 나오는 한 글자. */
function Letter({ delayMs, children }: { delayMs: number; children: string }) {
  return (
    <span
      className="inline-block animate-letter-bounce motion-reduce:animate-none"
      style={{ animationDelay: `${delayMs}ms` }}
    >
      {children}
    </span>
  )
}

/** 글자 아래에 작게 다는 뜻. */
function Meaning({
  className,
  children,
}: {
  className?: string
  children: string
}) {
  return (
    <span className={cn("absolute left-1/2 top-full", className)}>
      <span className="mt-[10px] block w-[80px] -translate-x-1/2 text-center text-base font-semibold">
        <span className="block animate-rise-in [animation-delay:1600ms] motion-reduce:animate-none">
          {children}
        </span>
      </span>
    </span>
  )
}
