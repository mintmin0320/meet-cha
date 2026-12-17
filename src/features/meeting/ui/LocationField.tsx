import Image from "next/image"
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
    value ? "bg-[#F5F7FF]" : "bg-[#F4F4F4]",
    "flex w-full items-center gap-[16px] rounded-lg p-[16px] text-left",
  )
  const text = (
    <span
      className={cn("w-full truncate font-normal", {
        "text-black": value,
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
          <Image
            src="/icons/search.svg"
            alt="주소 검색"
            width={24}
            height={24}
          />
        </button>
      ) : (
        <div className={boxStyle}>{text}</div>
      )}
    </div>
  )
}
