import { Search } from "lucide-react"
import type { ReactNode } from "react"

import { cn } from "@/shared/lib/cn"

type LocationFieldProps = {
  /** 칸 위에 붙는 설명 */
  children: ReactNode
  value: string | null
  placeholder?: string
  /** 주면 눌러서 주소를 찾는 칸이 되고, 안 주면 보여 주기만 한다. */
  onSearch?: () => void
}

/** 장소 한 칸. 직접 적지 않고 주소 검색으로만 채운다. */
export function LocationField({
  children,
  value,
  placeholder,
  onSearch,
}: LocationFieldProps) {
  const boxStyle = cn(
    value ? "bg-blue02" : "bg-ground",
    "flex w-full items-center gap-[16px] rounded-lg p-[16px] text-left",
  )
  const text = (
    <span
      className={cn("w-full truncate font-normal", {
        "text-ink": value,
        "text-muted": !value,
      })}
    >
      {value ?? placeholder}
    </span>
  )

  return (
    <div className="flex flex-col gap-[12px]">
      <p className="font-bold leading-[22.4px] tracking-[0.08px]">{children}</p>
      {onSearch ? (
        <button type="button" className={boxStyle} onClick={onSearch}>
          {text}
          <Search
            size={22}
            aria-label="주소 검색"
            className="shrink-0 text-blue01"
          />
        </button>
      ) : (
        <div className={boxStyle}>{text}</div>
      )}
    </div>
  )
}
