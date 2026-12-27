import { MEETING_CAPACITY } from "@/features/meeting/meeting"

/** 자리가 다 찼고 아직 안 뽑힌 약속의 링크를 연 사람이 닿는 곳. 구경도 시키지 않는다. 뽑힌 뒤에는 약속 화면이 결과만 보여 준다. */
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
