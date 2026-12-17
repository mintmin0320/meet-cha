import { joinMeeting } from "../meetingActions"

type JoinGateProps = {
  meetingId: string
}

/**
 * 초대 링크를 처음 연 사람이 닿는 문. **눌러야 자리가 배정된다.**
 *
 * 링크를 여는 것만으로 자리를 주면 사람이 아닌 방문자가 자리를 먹는다 — 메신저에
 * 링크를 붙이면 미리보기 수집기가 먼저 열어 보고, 그게 손님 자리를 가져가 버린다.
 * 그래서 여는 것(GET)과 앉는 것(POST)을 가른다.
 */
export function JoinGate({ meetingId }: JoinGateProps) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-title text-2xl">약속에 초대받았어요</h1>
        <p className="text-sm text-neutral-500">
          들어가면 상대와 만날 곳을 주고받을 수 있어요.
        </p>
      </div>

      <form action={joinMeeting}>
        <input type="hidden" name="meetingId" value={meetingId} />
        <button
          type="submit"
          className="w-full rounded-md bg-neutral-900 px-5 py-3 text-sm text-white"
        >
          약속에 들어가기
        </button>
      </form>
    </main>
  )
}
