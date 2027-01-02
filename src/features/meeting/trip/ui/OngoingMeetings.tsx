import { myLinkPath } from "../../meeting"
import { readOngoingMeetings } from "../ongoingMeetings"

import { OngoingLink } from "./OngoingLink"

/**
 * 시작 화면 위쪽의 「진행 중인 약속」. 누르면 그 약속의 지금 화면으로 간다 —
 * 어느 화면인지는 약속 주소가 가른다. 진행 중인 약속이 없으면 아무것도 그리지 않는다.
 *
 * 내 링크로 보낸다. 그 약속의 자리 쿠키가 지워졌어도 가는 길에 다시 심긴다.
 */
export async function OngoingMeetings() {
  const meetings = await readOngoingMeetings()
  if (meetings.length === 0) return null

  return (
    <section className="mt-[20px]" data-ongoing={meetings.length}>
      <h2 className="text-sm text-muted">진행 중인 약속</h2>
      <ul className="mt-[8px] flex flex-col gap-[8px]">
        {meetings.map(({ meetingId, place, status, token }) => (
          <li key={meetingId}>
            <OngoingLink
              href={myLinkPath(meetingId, token)}
              place={place}
              status={status}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
