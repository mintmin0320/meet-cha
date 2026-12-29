import { MEETING_CAPACITY } from "@/features/meeting/meeting"

/** 주고받아 정하는 약속(두 자리)이 다 찼을 때 링크를 연 사람이 닿는 곳. 가는 사람이 정해진 약속은 정원이 없어 여기 오지 않는다. */
export default function MeetingFullPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-3 p-6">
      <h1 className="font-title text-2xl">자리가 다 찼어요</h1>
      <p className="text-sm text-neutral-500">
        이 약속에는 이미 {MEETING_CAPACITY}명이 들어와 있어요. 새 약속을 만들어
        보세요.
      </p>
    </main>
  )
}
