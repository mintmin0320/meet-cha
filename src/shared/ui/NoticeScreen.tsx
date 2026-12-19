import type { ReactNode } from "react"

import { FlowTitle } from "./FlowTitle"

type NoticeScreenProps = {
  title: string
  description?: string
  /** 이 화면에서 할 수 있는 일. 맨 아래에 위에서부터 쌓인다. */
  children?: ReactNode
}

/**
 * 안내 한 장 — 하던 일을 이어갈 수 없을 때 무슨 일인지와 갈 곳을 알려 준다.
 * 제목과 설명은 위에, 할 수 있는 일은 아래에 둔다.
 */
export function NoticeScreen({
  title,
  description,
  children,
}: NoticeScreenProps) {
  return (
    <main className="flex h-dvh w-full flex-col bg-white px-[16px] pb-[10px] pt-[28px]">
      <FlowTitle>{title}</FlowTitle>
      {description && (
        <p className="mt-[12px] whitespace-pre-line break-keep text-[16px] leading-l text-muted">
          {description}
        </p>
      )}
      {children && (
        <div className="mt-auto flex flex-col items-center gap-[4px]">
          {children}
        </div>
      )}
    </main>
  )
}

/** 주된 행동 아래에 두는 덜 중요한 길. 버튼만큼 눈에 띄지 않게 글자로만 둔다. */
export const noticeSecondaryStyle =
  "flex h-[48px] w-full items-center justify-center text-[16px] text-muted underline underline-offset-4"
