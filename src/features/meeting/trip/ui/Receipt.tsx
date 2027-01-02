import type { ReactNode } from "react"

import { cn } from "@/shared/lib/cn"

import { formatElapsed } from "../../liveTrip/liveTrip"
import type { Route } from "../trip"

import { transportLabel } from "./routeCopy"

type ReceiptProps = {
  /** 틈에서 밀려 나오는 영수증인가. 지금 막 만들어지는 자리에 쓴다 */
  fromSlot?: boolean
  children: ReactNode
}

/** 고생 영수증 — 파란 바탕 위의 흰 종이. 아래는 뜯은 자국이다. 긴 값은 줄을 바꾸고 자르지 않는다. */
export function Receipt({ fromSlot = false, children }: ReceiptProps) {
  const paper = (
    <div
      className={cn(
        fromSlot && "animate-receipt-out motion-reduce:animate-none",
      )}
    >
      <div
        className={cn(
          "bg-white px-[24px] pb-[18px] pt-[24px] text-ink",
          !fromSlot && "rounded-t-md",
        )}
      >
        {children}
      </div>
      <TornEdge />
    </div>
  )
  if (!fromSlot) return paper

  return (
    <div className="relative pt-[10px]">
      <div
        aria-hidden
        className="absolute inset-x-[-8px] top-0 h-[20px] rounded-full bg-deep"
      />
      <div className="relative overflow-hidden">{paper}</div>
    </div>
  )
}

function TornEdge() {
  return (
    <svg
      aria-hidden
      width="100%"
      height="13"
      // 종이와 톱니 사이에 바탕색 실금이 보이지 않게 조금 겹친다.
      className="-mt-px block"
    >
      <pattern
        id="torn-edge"
        width="14"
        height="13"
        patternUnits="userSpaceOnUse"
      >
        <path d="M0 0H14V1L7 13L0 1Z" fill="#fff" />
      </pattern>
      <rect width="100%" height="13" fill="url(#torn-edge)" />
    </svg>
  )
}

export function ReceiptTitle({
  children,
  caption,
}: {
  children: ReactNode
  caption: ReactNode
}) {
  return (
    <div className="text-center">
      <h1 className="text-2xl font-bold">{children}</h1>
      <p className="break-keep text-sm text-muted [overflow-wrap:anywhere]">
        {caption}
      </p>
    </div>
  )
}

/** 영수증 안을 나누는 점선. */
export function ReceiptDivider() {
  return (
    <div
      aria-hidden
      className="my-[14px] border-t-2 border-dashed border-crease"
    />
  )
}

export function ReceiptRow({
  label,
  children,
}: {
  label: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex items-baseline justify-between gap-[16px] py-[4px]">
      <dt className="min-w-[3em] shrink-[99] break-keep text-muted">{label}</dt>
      <dd className="break-keep text-right text-lg font-bold">{children}</dd>
    </div>
  )
}

/** 이름표 아래에 길게 적는 것 — 한마디, 갚을 것. */
export function ReceiptNote({
  label,
  children,
}: {
  label: ReactNode
  children: ReactNode
}) {
  return (
    <div>
      <p className="text-sm text-muted">{label}</p>
      <p className="break-keep text-lg font-bold [overflow-wrap:anywhere]">
        {children}
      </p>
    </div>
  )
}

export type Burden = Pick<
  Route,
  "transports" | "durationMinutes" | "fareWon" | "transferCount"
>

/** 고른 경로의 고생을 적은 세 줄. */
export function BurdenRows({ burden }: { burden: Burden }) {
  return (
    <dl>
      <ReceiptRow
        label={burden.transports.map((each) => transportLabel[each]).join(", ")}
      >
        <span className="whitespace-nowrap">
          {formatElapsed(burden.durationMinutes)}
        </span>
      </ReceiptRow>
      <ReceiptRow label="교통비">
        {burden.fareWon.toLocaleString("ko-KR")}원
      </ReceiptRow>
      <ReceiptRow label="환승">{burden.transferCount}회</ReceiptRow>
    </dl>
  )
}

/** 영수증의 「갚을 것」. 아직 안 뽑혔으면 비어 있다고 적는다. */
export function PrizeRow({ prize }: { prize: string | null }) {
  return (
    <div className="flex items-baseline justify-between gap-[16px]">
      <p className="shrink-0 font-bold">갚을 것</p>
      {prize === null ? (
        <p className="break-keep text-right text-lg font-bold text-muted">
          아직 비어 있어요
        </p>
      ) : (
        <p
          data-drawn-prize
          className="break-keep text-right text-lg font-bold [overflow-wrap:anywhere]"
        >
          {prize}
        </p>
      )}
    </div>
  )
}
