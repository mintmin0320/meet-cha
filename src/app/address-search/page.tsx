import { Suspense } from "react"

import { OngoingMeetings } from "@/features/meeting/trip/ui/OngoingMeetings"
import { TripStartForm } from "@/features/meeting/trip/ui/TripStartForm"
import { FlowTitle } from "@/shared/ui/FlowTitle"

export default function AddressSearchPage() {
  return (
    <main className="h-dvh w-full bg-white px-[16px] pt-[28px]">
      <FlowTitle>{`이번 만남 장소는\n어디인가요?`}</FlowTitle>
      {/* 저장소를 기다리느라 시작 화면이 늦게 뜨지 않게 따로 받는다. */}
      <Suspense fallback={null}>
        <OngoingMeetings />
      </Suspense>
      <TripStartForm />
    </main>
  )
}
