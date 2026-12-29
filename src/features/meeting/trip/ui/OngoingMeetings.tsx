import Link from "next/link"

import type { OngoingStatus } from "../ongoingMeeting"
import { readOngoingMeetings } from "../ongoingMeetings"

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

/**
 * 시작 화면 위쪽의 「진행 중인 약속」. 누르면 그 약속의 지금 화면으로 간다 —
 * 어느 화면인지는 약속 주소가 가른다. 진행 중인 약속이 없으면 아무것도 그리지 않는다.
 */
export async function OngoingMeetings() {
  const meetings = await readOngoingMeetings()
  if (meetings.length === 0) return null

  return (
    <section className="mt-[20px]" data-ongoing={meetings.length}>
      <h2 className="text-xs text-muted">진행 중인 약속</h2>
      <ul className="mt-[8px] flex flex-col gap-[8px]">
        {meetings.map(({ meetingId, place, status }) => (
          <li key={meetingId}>
            <Link
              href={`/m/${meetingId}`}
              className="flex items-center gap-[12px] rounded-lg border border-[#E5EBFF] p-[12px]"
              data-ongoing-status={status}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink">{place}</p>
                <p className="text-xs text-muted">{statusCopy[status]}</p>
              </div>
              <span className="shrink-0 rounded-md bg-[#E5EBFF] px-[12px] py-[8px] text-sm font-bold text-blue01">
                이어서 하기
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
