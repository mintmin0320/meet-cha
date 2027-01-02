"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

const SPLASH_SECONDS = 3

/** 앱 아이콘과 같은 캡슐 셋. 왼쪽, 오른쪽, 앞 순서로 떨어진다. */
const CAPSULES = [
  { x: 345, y: 395, r: 215, tilt: -14, top: "#FDF1CF", bottom: "#F9D56B" },
  { x: 690, y: 420, r: 205, tilt: 12, top: "#FFE4D2", bottom: "#FF9B7D" },
  { x: 512, y: 655, r: 225, tilt: 8, top: "#D6F1EC", bottom: "#6FD8C8" },
]

/** 첫 화면. 캡슐, 이름, 소개 한 줄이 차례로 나오고 시작 화면으로 넘어간다. */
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
      <h1 className="animate-rise-in text-[44px] font-bold [animation-delay:600ms] motion-reduce:animate-none">
        밋챠
      </h1>
      <p className="mt-[8px] animate-rise-in break-keep text-lg [animation-delay:950ms] motion-reduce:animate-none">
        멀리 가는 내 고생, 친구가 뽑기로 갚아요
      </p>
    </main>
  )
}
