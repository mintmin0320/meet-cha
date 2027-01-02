import type { LucideIcon } from "lucide-react"

import { cn } from "@/shared/lib/cn"

type LocationFieldProps = {
  icon: LucideIcon
  /** 무엇을 정하는 칸인가 */
  name: string
  value: string | null
  placeholder: string
  onSearch: () => void
}

/** 장소 한 줄. 직접 적지 않고, 누르면 주소를 찾는다. */
export function LocationField({
  icon: Icon,
  name,
  value,
  placeholder,
  onSearch,
}: LocationFieldProps) {
  return (
    <button
      type="button"
      className="flex min-h-[72px] w-full items-center gap-[12px] py-[10px] text-left"
      onClick={onSearch}
    >
      <Icon size={22} aria-hidden className="shrink-0 text-blue01" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-muted">{name}</span>
        <span
          className={cn(
            "block break-keep [overflow-wrap:anywhere]",
            value ? "font-semibold text-ink" : "text-muted",
          )}
        >
          {value ?? placeholder}
        </span>
      </span>
      <span className="sr-only">주소 검색</span>
      <span aria-hidden className={rowActionStyle}>
        {value ? "바꾸기" : "찾기"}
      </span>
    </button>
  )
}

/** 줄 끝에 두는 작은 행동. 누르는 자리는 44px 를 지킨다. */
export const rowActionStyle =
  "flex h-[44px] shrink-0 items-center rounded-md bg-blue02 px-[14px] text-sm font-semibold text-blue01"
