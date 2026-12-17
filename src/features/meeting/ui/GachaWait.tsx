"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

type GachaWaitProps = {
  text: string
  /** 연출이 끝나면 넘어갈 주소 */
  nextHref: string
}

const WAIT_SECONDS = 3

/** 캡슐이 구르는 걸 잠깐 보여 주고 다음 화면으로 넘긴다. */
export function GachaWait({ text, nextHref }: GachaWaitProps) {
  const router = useRouter()

  useEffect(() => {
    // 뒤로 가기로 이 연출에 다시 갇히지 않게 기록을 갈아 끼운다.
    const timer = setTimeout(
      () => router.replace(nextHref),
      WAIT_SECONDS * 1000,
    )
    return () => clearTimeout(timer)
  }, [router, nextHref])

  return (
    <main className="flex h-dvh w-full flex-col items-center bg-white">
      <h1 className="mx-[60px] mt-[80px] text-xl font-bold tracking-[-0.4px] text-ink">
        {text}
      </h1>
      <div className="relative mt-[48px] h-[464px] w-[290px]">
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
          className="absolute left-[10%] top-[30%]"
          priority
          unoptimized
        />
        <Image
          src="/gacha/rolling-mint.webp"
          width={120}
          height={120}
          alt=""
          className="absolute left-[50%] top-[30%]"
          priority
          unoptimized
        />
        <Image
          src="/gacha/rolling-yellow.webp"
          width={120}
          height={120}
          alt=""
          className="absolute left-[28%] top-[13%]"
          priority
          unoptimized
        />
      </div>
    </main>
  )
}
