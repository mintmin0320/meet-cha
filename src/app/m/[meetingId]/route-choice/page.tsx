import Image from "next/image"

import { ROUTES_ARE_PROVISIONAL } from "@/features/meeting/trip/routeFinder"
import { readTravelerSeat } from "@/features/meeting/trip/tripAccess"
import { LocationField } from "@/features/meeting/trip/ui/LocationField"
import { RouteChoice } from "@/features/meeting/trip/ui/RouteChoice"
import { FlowTitle } from "@/shared/ui/FlowTitle"

export default async function RouteChoicePage({
  params,
}: PageProps<"/m/[meetingId]/route-choice">) {
  const { meetingId } = await params
  const { me, trip, spot } = await readTravelerSeat(meetingId, [
    "chooseRoute",
    "setPrize",
  ])

  return (
    <main className="h-full w-full bg-white px-[16px] pt-[28px]">
      <FlowTitle>{`만날 곳까지 가는\n경로를 알아보았어요`}</FlowTitle>
      <div className="mt-[24px] flex flex-col gap-[36px]">
        <LocationField value={me.departure?.label ?? null}>
          <span className="text-blue01">나</span>는 여기서 출발해요
        </LocationField>
        <LocationField value={spot.place.label}>
          <span className="text-blue01">친구</span>를 만나는 곳은 여기예요
        </LocationField>
      </div>
      {ROUTES_ARE_PROVISIONAL && (
        <div className="mt-[16px] flex items-center gap-[4px]">
          <Image src="/icons/notice.svg" width={14} height={14} alt="" />
          <p className="text-[14px]">
            <span className="font-bold underline">시간과 요금은 예시 값</span>
            이에요. 실제 경로와 달라요.
          </p>
        </div>
      )}
      <RouteChoice
        meetingId={meetingId}
        routes={trip.routes}
        selectedRouteId={trip.selectedRouteId}
      />
    </main>
  )
}
