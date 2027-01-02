import type { ButtonHTMLAttributes, ReactNode } from "react"

import { cn } from "@/shared/lib/cn"

import { Spinner } from "./Spinner"

type ButtonTheme = "blue" | "yellow" | "lift" | "capsule"

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  theme: ButtonTheme
  /** 누른 뒤 답을 기다리는 중. 스피너가 돌고 다시 눌리지 않는다. */
  pending?: boolean
}

const themeStyle: Record<ButtonTheme, string> = {
  blue: "bg-blue01 text-white",
  // 파란 바탕 위 — 주된 버튼은 노랑, 둘째 버튼은 옅은 파랑
  yellow: "bg-yellow01 text-ink",
  lift: "bg-lift text-white",
  // 캡슐 화면
  capsule: "rounded-full bg-capsule font-display font-normal text-white",
}

/** 버튼 한 개가 차지하는 모양. 링크를 버튼처럼 보이게 할 때도 같은 값을 쓴다. */
export function buttonStyle(theme: ButtonTheme, className?: string) {
  return cn(
    // 기다리는 중에는 회색으로 죽이지 않는다 — 못 누르는 것이 아니라 눌린 것이다.
    "[&:disabled:not([aria-busy=true])]:bg-[#E1E5EF] [&:disabled:not([aria-busy=true])]:text-muted",
    // 누르는 순간 바로 답한다. 못 누르는 버튼은 움직이지 않는다.
    "transition-transform duration-100 active:scale-[0.97] disabled:active:scale-100 motion-reduce:active:scale-100",
    "flex h-[56px] w-[735px] items-center justify-center rounded-lg text-lg font-bold leading-l tracking-[0.09px] mo:w-full",
    // 모양도 바꾸는 주제가 있어 기본 모양 뒤에 둔다.
    themeStyle[theme],
    className,
  )
}

/** 화면 아래에 붙여 두는 자리. 한 화면의 주된 행동 하나에 쓴다. */
export const pinnedToBottom =
  "fixed bottom-0 left-1/2 z-10 mb-[10px] max-w-[calc(100%-32px)] -translate-x-1/2"

/** 버튼 안의 글자. 기다리는 동안은 스피너로 바뀌고, 글자는 화면 읽기 도구에만 남는다. */
export function ButtonLabel({
  pending,
  children,
}: {
  pending: boolean
  children: ReactNode
}) {
  if (!pending) return children

  return (
    <>
      <Spinner size={40} />
      <span className="sr-only">{children}</span>
    </>
  )
}

export function Button({
  theme,
  className,
  pending = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonStyle(theme, className)}
      disabled={disabled || pending}
      aria-busy={pending}
      {...props}
    >
      <ButtonLabel pending={pending}>{children}</ButtonLabel>
    </button>
  )
}
