import { Suspense } from "react"

import { OngoingMeetings } from "@/features/meeting/trip/ui/OngoingMeetings"
import { TripStartForm } from "@/features/meeting/trip/ui/TripStartForm"
import { hasPrivacyConsent } from "@/shared/privacy/privacyConsent"
import { PrivacyConsentForm } from "@/shared/privacy/PrivacyConsentForm"
import { FlowTitle } from "@/shared/ui/FlowTitle"

export default async function AddressSearchPage() {
  const agreed = await hasPrivacyConsent()

  return (
    <main className="min-h-dvh w-full bg-ground px-[16px] pt-[28px]">
      <FlowTitle>
        {agreed
          ? "이번 고생은 어디까지인가요?"
          : "시작하기 전에\n개인정보 이용에 동의해 주세요"}
      </FlowTitle>
      {/* 저장소를 기다리느라 시작 화면이 늦게 뜨지 않게 따로 받는다. */}
      <Suspense fallback={null}>
        <OngoingMeetings />
      </Suspense>
      {agreed ? <TripStartForm /> : <PrivacyConsentForm />}
    </main>
  )
}
