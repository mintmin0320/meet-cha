import Link from "next/link"

import { cn } from "@/shared/lib/cn"

type StartLinkProps = {
  className?: string
}

/**
 * 시작 화면으로 가는 작은 길. 할 일이 끝난 화면에 둔다.
 * 앱에는 주소창이 없고, 앱이 웹 화면을 되살린 뒤에는 뒤로 쓸어도 갈 곳이 없다.
 */
export function StartLink({ className }: StartLinkProps) {
  return (
    <Link
      href="/"
      className={cn(
        "px-[12px] py-[8px] text-sm text-muted underline underline-offset-4",
        className,
      )}
    >
      처음으로
    </Link>
  )
}
