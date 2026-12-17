"use client"

import { cn } from "@/shared/lib/cn"
import { Button, pinnedToBottom } from "@/shared/ui/Button"
import { Modal } from "@/shared/ui/Modal"

import type { CapsuleColor } from "../gacha"

type CardTone = CapsuleColor | "plain"

type CapsuleCardModalProps = {
  /** 캡슐 색을 주면 그 색 카드로, `plain` 이면 기본 파랑 카드로 뜬다. */
  tone: CardTone
  heading: string
  text: string
  onClose: () => void
}

const toneStyle: Record<CardTone, { card: string; accent: string }> = {
  mint: { card: "bg-[#DFF4F2]", accent: "text-[#5EC7B9]" },
  orange: { card: "bg-[#FDE6E1]", accent: "text-[#FC9A7B]" },
  yellow: { card: "bg-[#FDF2D5]", accent: "text-[#F8D169]" },
  plain: { card: "bg-[#E5EBFF]", accent: "text-blue01" },
}

/** 한 줄짜리 내용을 크게 보여 주는 카드 — 뽑기 결과와 받은 한마디가 같은 틀을 쓴다. */
export function CapsuleCardModal({
  tone,
  heading,
  text,
  onClose,
}: CapsuleCardModalProps) {
  const style = toneStyle[tone]

  return (
    <Modal
      onClose={onClose}
      backdropClassName="bg-[#202020]/90"
      className={cn(
        "flex min-h-[214px] w-[343px] max-w-[calc(100%-32px)] flex-col items-center gap-[16px] rounded-[20px] px-[32px] py-[24px]",
        style.card,
      )}
    >
      <p className={cn("font-bold tracking-[-0.32px]", style.accent)}>
        {heading}
      </p>
      <div className="flex flex-1 items-center justify-center">
        <p className="break-words text-center font-title text-2xl font-bold leading-xl tracking-[-0.48px] text-ink">
          {text}
        </p>
      </div>
      <Button
        type="button"
        theme="blue"
        className={pinnedToBottom}
        onClick={onClose}
      >
        확인
      </Button>
    </Modal>
  )
}
