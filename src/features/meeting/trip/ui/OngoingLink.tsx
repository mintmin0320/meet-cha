"use client"

import { useEffect, useState, type MouseEvent } from "react"

import { cn } from "@/shared/lib/cn"
import { Spinner } from "@/shared/ui/Spinner"

import type { OngoingStatus } from "../ongoingMeeting"

const statusCopy: Record<OngoingStatus, string> = {
  making: "만드는 중이에요",
  waitingDraw: "친구의 뽑기를 기다리고 있어요",
  beforeDeparture: "출발하기 전이에요",
  onTheWay: "가는 중이에요",
  friendMaking: "친구가 준비하고 있어요",
  yourDraw: "뽑을 차례예요",
  friendBeforeDeparture: "친구가 출발하기 전이에요",
  friendOnTheWay: "친구가 오고 있어요",
}

/** 여는 것을 사용자가 멈추면 알려 주는 것이 없다. 영영 잠기지 않게 이만큼 뒤에는 푼다. */
const OPENING_LOCK_MS = 10000

type OngoingLinkProps = {
  href: string
  place: string
  status: OngoingStatus
}

/**
 * 진행 중인 약속 하나. 누르면 화면이 바뀔 때까지 기다리는 표시를 낸다 —
 * 앱에는 브라우저의 불러오는 막대가 없어 눌렸는지 알 수 없다.
 *
 * 미리 받아 오지 않도록 `Link` 대신 보통 링크를 쓴다 — 내 링크는 열 때 쿠키를 심는 주소다.
 */
export function OngoingLink({ href, place, status }: OngoingLinkProps) {
  const [opening, setOpening] = useState(false)

  // 뒤로 돌아오면 브라우저가 떠날 때의 화면을 그대로 되살린다. 그때 표시를 거둔다.
  useEffect(() => {
    const reset = () => setOpening(false)
    window.addEventListener("pageshow", reset)
    return () => window.removeEventListener("pageshow", reset)
  }, [])

  function handleClick(event: MouseEvent) {
    // 새 탭으로 여는 누르기에서는 이 화면이 남는다.
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    if (opening) {
      event.preventDefault()
      return
    }
    setOpening(true)
    setTimeout(() => setOpening(false), OPENING_LOCK_MS)
  }

  return (
    <a
      href={href}
      className="flex items-center gap-[12px] rounded-lg border border-[#E5EBFF] p-[12px]"
      data-ongoing-status={status}
      aria-busy={opening}
      onClick={handleClick}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-ink">{place}</p>
        <p className="text-xs text-muted">{statusCopy[status]}</p>
      </div>
      <span
        className={cn(
          "relative shrink-0 rounded-md bg-[#E5EBFF] px-[12px] py-[8px] text-sm font-bold text-blue01",
          { "bg-blue01": opening },
        )}
      >
        이어서 하기
        {opening && (
          <Spinner size={24} className="absolute inset-0 m-auto text-white" />
        )}
      </span>
    </a>
  )
}
