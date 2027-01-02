import type { ReactNode } from "react"

type FlowTitleProps = {
  children: ReactNode
}

/** 단계마다 맨 위에 놓이는 큰 제목. 줄바꿈 문자를 그대로 살린다. */
export function FlowTitle({ children }: FlowTitleProps) {
  return (
    <h1 className="whitespace-pre-line break-keep text-2xl font-bold leading-xl tracking-tighter048 text-ink">
      {children}
    </h1>
  )
}
