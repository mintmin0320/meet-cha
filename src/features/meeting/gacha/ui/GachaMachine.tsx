import Image from "next/image"
import type { ReactNode } from "react"

import { truncate } from "@/shared/lib/truncate"

type GachaMachineProps = {
  /** 민트 캡슐에 붙일 글자. 조건이 걸리기 전이면 비운다. */
  prizeLabel?: string
  /** 민트 캡슐 이름표 자리에 글자 대신 놓을 것 (조건을 적으러 가는 버튼 등) */
  mintSlot?: ReactNode
  /** 기계 위에 덧놓을 것. 기계 상자를 기준으로 자리를 잡는다. */
  children?: ReactNode
}

const LABEL_MAX_LENGTH = 8

/** 민트 캡슐 이름표가 놓이는 자리. 글자든 버튼이든 같은 자리에 같은 기울기로 놓인다. */
export const mintLabelPosition =
  "absolute left-[51%] top-[40%] -translate-x-1/2 -translate-y-[20px] rotate-[6.1deg]"

export const mintLabelStyle =
  "flex h-[42px] w-[114px] items-center justify-center rounded-[10px] bg-white text-center text-sm font-bold tracking-[-0.28px] text-mint01"

/** 뽑기 기계와 캡슐 셋. 조건이 걸리면 민트 캡슐에 그 글자가 붙는다. */
export function GachaMachine({
  prizeLabel,
  mintSlot,
  children,
}: GachaMachineProps) {
  return (
    <div className="relative mx-auto h-[620px] w-[375px] max-w-full shrink-0 overflow-hidden">
      <Image
        src="/gacha/machine.svg"
        width={375}
        height={620}
        alt="뽑기 기계"
        className="absolute inset-x-0 top-0 mx-auto"
        priority
      />
      <Image
        src="/gacha/capsule-yellow.svg"
        width={270}
        height={282}
        alt=""
        className="absolute left-[-5.5%] top-[6%]"
      />
      <Image
        src="/gacha/capsule-orange.svg"
        width={211}
        height={254}
        alt=""
        className="absolute left-[44%] top-[12%]"
      />
      <div className="absolute left-[12%] top-[34.5%]">
        <Image src="/gacha/capsule-mint.svg" width={265} height={265} alt="" />
        {mintSlot ??
          (prizeLabel && (
            <span className={`${mintLabelPosition} ${mintLabelStyle}`}>
              {truncate(prizeLabel, LABEL_MAX_LENGTH)}
            </span>
          ))}
      </div>
      {children}
    </div>
  )
}
