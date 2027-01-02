import Link from "next/link"

import { cn } from "@/shared/lib/cn"

const links = [
  { href: "/terms", name: "이용약관" },
  { href: "/privacy", name: "개인정보 처리방침" },
]

export function PolicyLinks({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-x-[16px]", className)}>
      {links.map(({ href, name }) => (
        <Link
          key={href}
          href={href}
          className="inline-flex min-h-[44px] items-center text-sm text-muted underline underline-offset-4"
        >
          {name}
        </Link>
      ))}
    </div>
  )
}
