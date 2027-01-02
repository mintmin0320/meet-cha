"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { cn } from "@/shared/lib/cn"

const SPLASH_SECONDS = 3

/** 앱 아이콘과 같은 캡슐 셋. 왼쪽, 오른쪽, 앞 순서로 떨어진다. */
const CAPSULES = [
  { x: 345, y: 395, r: 215, tilt: -14, top: "#FDF1CF", bottom: "#F9D56B" },
  { x: 690, y: 420, r: 205, tilt: 12, top: "#FFE4D2", bottom: "#FF9B7D" },
  { x: 512, y: 655, r: 225, tilt: 8, top: "#D6F1EC", bottom: "#6FD8C8" },
]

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
        {CAPSULES.map(({ x, y, r, tilt, top, bottom }, index) => (
          <g
            key={bottom}
            className="animate-capsule-drop motion-reduce:animate-none"
            style={{ animationDelay: `${index * 120}ms` }}
          >
            <g transform={`rotate(${tilt} ${x} ${y})`}>
              <circle cx={x} cy={y} r={r} fill={top} />
              <path
                d={`M${x - r} ${y} A${r} ${r} 0 0 0 ${x + r} ${y} Z`}
                fill={bottom}
              />
              <ellipse
                cx={x - r * 0.4}
                cy={y - r * 0.57}
                rx={r * 0.21}
                ry={r * 0.095}
                fill="#fff"
                transform={`rotate(-32 ${x - r * 0.4} ${y - r * 0.57})`}
              />
            </g>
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
