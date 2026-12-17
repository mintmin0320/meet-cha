import type { ButtonHTMLAttributes } from "react"

import { cn } from "@/shared/lib/cn"

type ButtonTheme = "blue" | "mint" | "gradient"

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  theme: ButtonTheme
}

const themeStyle: Record<ButtonTheme, string> = {
  blue: "bg-blue01 text-white",
  mint: "bg-mint01 text-white",
  gradient: "bg-capsule-gradient text-white",
}

/** 버튼 한 개가 차지하는 모양. 링크를 버튼처럼 보이게 할 때도 같은 값을 쓴다. */
export function buttonStyle(theme: ButtonTheme, className?: string) {
  return cn(
    "disabled:bg-[#DBDBDB] disabled:text-[#B8B8B8]",
    themeStyle[theme],
    "flex h-[60px] w-[735px] items-center justify-center rounded-[10px] text-[18px] font-bold leading-l tracking-[0.09px] mo:w-full",
    className,
  )
}

/** 화면 아래에 붙여 두는 자리. 한 화면의 주된 행동 하나에 쓴다. */
export const pinnedToBottom =
  "fixed bottom-0 left-1/2 z-10 mb-[10px] max-w-[calc(100%-32px)] -translate-x-1/2"

export function Button({ theme, className, children, ...props }: ButtonProps) {
  return (
    <button className={buttonStyle(theme, className)} {...props}>
      {children}
    </button>
  )
}
