import Link from "next/link"

import { cn } from "@/shared/lib/cn"

export function PrivacyLink({ className }: { className?: string }) {
  return (
    <Link
      href="/privacy"
      className={cn(
        "inline-flex min-h-[44px] items-center text-sm text-muted underline underline-offset-4",
        className,
      )}
    >
      개인정보 처리방침
    </Link>
  )
}
