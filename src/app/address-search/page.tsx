import { TripStartForm } from "@/features/meeting/trip/ui/TripStartForm"
import { FlowTitle } from "@/shared/ui/FlowTitle"

export default function AddressSearchPage() {
  return (
    <main className="h-dvh w-full bg-white px-[16px] pt-[28px]">
      <FlowTitle>{`이번 만남 장소는\n어디인가요?`}</FlowTitle>
      <TripStartForm />
    </main>
  )
}
