"use client"

import { Button } from "@/shared/ui/Button"
import { Modal } from "@/shared/ui/Modal"

import type { CapsuleColor } from "../gacha"

type CapsuleResultProps = {
  capsule: CapsuleColor
  prize: string
  onClose: () => void
}

/** 바탕이 캡슐 색이라, 열린 캡슐은 묻히지 않게 더 옅은 뚜껑과 더 짙은 통으로 그린다. */
const openedLook: Record<
  CapsuleColor,
  { ground: string; lid: string; lidSeam: string; cup: string; cupSeam: string }
> = {
  orange: {
    ground: "bg-[#FF9B7D]",
    lid: "#FFF0E5",
    lidSeam: "#F4C9B3",
    cup: "#DA5739",
    cupSeam: "#B8402A",
  },
  mint: {
    ground: "bg-mint01",
    lid: "#EAF8F5",
    lidSeam: "#B5DFD8",
    cup: "#2A9C8B",
    cupSeam: "#1E7D6F",
  },
  yellow: {
    ground: "bg-yellow01",
    lid: "#FFF8E3",
    lidSeam: "#EBD596",
    cup: "#DB9A1F",
    cupSeam: "#B57C12",
  },
}

/** 뽑은 결과. 화면이 뽑힌 캡슐의 색으로 차고, 캡슐이 열리며 종이가 나온다. 닫으면 영수증으로 돌아간다. */
export function CapsuleResult({ capsule, prize, onClose }: CapsuleResultProps) {
  const look = openedLook[capsule]

  return (
    <Modal
      onClose={onClose}
      backdropClassName={look.ground}
      className="flex h-full max-w-[767px] flex-col overflow-y-auto bg-transparent px-[20px] pb-[10px] pt-[clamp(20px,7dvh,60px)] text-capsule"
    >
      <h2 className="whitespace-pre-line font-display text-[40px] leading-[1.25]">
        {"이걸로\n갚으면 돼요!"}
      </h2>
      <div className="my-auto flex flex-col items-center py-[12px]">
        <svg
          aria-hidden
          viewBox="0 0 290 160"
          className="w-[min(290px,34dvh,80%)] -rotate-[10deg] animate-lid-open motion-reduce:animate-none"
        >
          <path d="M5 145A140 140 0 0 1 285 145V157H5Z" fill={look.lid} />
          <path d="M5 145H285V157H5Z" fill={look.lidSeam} />
          <ellipse
            cx="82"
            cy="72"
            rx="27"
            ry="12"
            fill="#fff"
            transform="rotate(-45 82 72)"
          />
        </svg>
        <p className="relative z-10 flex min-h-[86px] w-[min(290px,100%)] -rotate-3 animate-paper-out items-center justify-center break-keep rounded-2xl bg-white px-[20px] py-[14px] text-center font-display text-2xl [overflow-wrap:anywhere] motion-reduce:animate-none">
          {prize}
        </p>
        <svg
          aria-hidden
          viewBox="0 0 290 152"
          className="mt-[8px] w-[min(290px,34dvh,80%)]"
        >
          <path d="M0 0H290V7A145 145 0 0 1 0 7Z" fill={look.cup} />
          <path d="M0 0H290V7L289 14H1L0 7Z" fill={look.cupSeam} />
        </svg>
      </div>
      <Button
        type="button"
        theme="capsule"
        className="w-full shrink-0"
        onClick={onClose}
      >
        영수증에 붙이기
      </Button>
    </Modal>
  )
}
