"use client"

import Image from "next/image"
import { useEffect, useState } from "react"

import { cn } from "@/shared/lib/cn"

import type { CapsuleColor } from "../gacha"

type GachaRevealProps = {
  capsule: CapsuleColor
  prize: string
  /** 보고 있는 사람이 뽑은 쪽(= 해 줄 쪽)인가. */
  owedByMe: boolean
}

const ROLLING_SECONDS = 3

const capsuleTheme: Record<CapsuleColor, { card: string; accent: string }> = {
  mint: { card: "bg-[#DFF4F2]", accent: "text-[#5EC7B9]" },
  orange: { card: "bg-[#FDE6E1]", accent: "text-[#FC9A7B]" },
  yellow: { card: "bg-[#FDF2D5]", accent: "text-[#E0B43C]" },
}

/** 캡슐이 구르는 걸 잠깐 보여 준 뒤 결과를 연다. 결과보다 **뽑는 순간**이 이벤트다. */
export function GachaReveal({ capsule, prize, owedByMe }: GachaRevealProps) {
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setRevealed(true), ROLLING_SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [])

  if (!revealed) {
    return (
      <div className="flex flex-col items-center gap-6">
        <p className="text-lg font-bold">캡슐이 굴러 나오는 중…</p>
        <div className="relative h-[464px] w-[290px]">
          <Image
            src="/gacha/machine-mini.svg"
            width={290}
            height={464}
            alt="뽑기 기계"
            priority
          />
          <Image
            src="/gacha/rolling-orange.webp"
            width={120}
            height={120}
            alt=""
            unoptimized
            className="absolute left-[10%] top-[37%]"
          />
          <Image
            src="/gacha/rolling-mint.webp"
            width={120}
            height={120}
            alt=""
            unoptimized
            className="absolute left-[50%] top-[37%]"
          />
          <Image
            src="/gacha/rolling-yellow.webp"
            width={120}
            height={120}
            alt=""
            unoptimized
            className="absolute left-[28%] top-[21%]"
          />
        </div>
      </div>
    )
  }

  const theme = capsuleTheme[capsule]

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-4 rounded-[20px] px-8 py-8 text-center",
        theme.card,
      )}
    >
      <p className={cn("font-bold", theme.accent)}>🎊 뽑기 결과 🎊</p>
      <Image
        src={`/gacha/capsule-${capsule}.svg`}
        width={140}
        height={140}
        alt=""
      />
      <p className="break-words font-title text-2xl text-neutral-900">
        {prize}
      </p>
      <p className="text-sm text-neutral-600">
        {owedByMe
          ? "내가 상대에게 해 줄 일이에요."
          : "상대가 나에게 해 줄 일이에요."}
      </p>
    </div>
  )
}
