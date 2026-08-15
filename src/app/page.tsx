import { createMeeting } from "@/features/meeting/meetingActions"

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 p-6">
      <h1 className="font-title text-2xl">meet-cha</h1>
      <form action={createMeeting}>
        <button
          type="submit"
          className="rounded-md bg-neutral-900 px-5 py-3 text-sm text-white"
        >
          약속 만들기
        </button>
      </form>
    </main>
  )
}
