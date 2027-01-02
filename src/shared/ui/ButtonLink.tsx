"use client"

import Link, { useLinkStatus } from "next/link"
import type { MouseEvent, ReactNode } from "react"

import { ButtonLabel, buttonStyle } from "./Button"

type ButtonLinkProps = {
  href: string
  theme: Parameters<typeof buttonStyle>[0]
  className?: string
  children: ReactNode
}

function LinkLabel({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus()

  return <ButtonLabel pending={pending}>{children}</ButtonLabel>
}

/** 기다리는 중인지는 링크 안쪽만 안다. 표시가 떠 있으면 다시 누른 것을 무른다 — 키보드로 눌러도 같다. */
function ignoreWhileWaiting(event: MouseEvent<HTMLAnchorElement>) {
  if (event.currentTarget.querySelector("[data-waiting]"))
    event.preventDefault()
}

/** 버튼처럼 생긴 링크. 다음 화면이 올 때까지 기다리는 표시를 내고 다시 눌리지 않는다. */
export function ButtonLink({
  href,
  theme,
  className,
  children,
}: ButtonLinkProps) {
  return (
    <Link
      href={href}
      className={buttonStyle(theme, className)}
      onClick={ignoreWhileWaiting}
    >
      <LinkLabel>{children}</LinkLabel>
    </Link>
  )
}
