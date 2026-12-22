"use client"

import Image from "next/image"
import { useActionState, useState } from "react"

import { cn } from "@/shared/lib/cn"
import { AddressSearch, type PickedAddress } from "@/shared/ui/AddressSearch"
import { Button, pinnedToBottom } from "@/shared/ui/Button"
import { Modal } from "@/shared/ui/Modal"

import { searchOdsay } from "../odsaySearch"
import type { TripStepResult } from "../trip"
import { locateTripEnds, startTrip } from "../tripActions"

import { LocationField } from "./LocationField"
import { routeSearchError } from "./routeCopy"
import { RouteSearching } from "./RouteSearching"
import { useErrorToast } from "../../ui/useErrorToast"

type FieldName = "departure" | "spot"

const initialResult: TripStepResult = { error: null }

/**
 * 서버에서 두 지점의 좌표를 받고, 브라우저에서 경로를 조회해, 후보를 실어 약속을 만들러 보낸다.
 * 경로 조회만 브라우저에서 하는 까닭은 `odsaySearch` 에 있다.
 */
async function findRoutesAndStart(
  previous: TripStepResult,
  formData: FormData,
): Promise<TripStepResult> {
  const ends = await locateTripEnds(formData)
  if (!ends.ok) return { error: ends.error }

  const reading = await searchOdsay(ends.from, ends.to)
  if (!reading.ok) return { error: routeSearchError[reading.reason] }

  formData.set("routes", JSON.stringify(reading.routes))
  return startTrip(previous, formData)
}

/** 출발 지점과 만날 곳을 주소 검색으로 정하고 경로를 알아보러 간다. */
export function TripStartForm() {
  const [result, formAction, pending] = useActionState(
    findRoutesAndStart,
    initialResult,
  )
  const [places, setPlaces] = useState<Record<FieldName, PickedAddress | null>>(
    { departure: null, spot: null },
  )
  const [searching, setSearching] = useState<FieldName | null>(null)

  useErrorToast(result)

  function handlePick(address: PickedAddress) {
    if (searching) setPlaces((prev) => ({ ...prev, [searching]: address }))
    setSearching(null)
  }

  return (
    <>
      {pending && <RouteSearching />}
      {/* 보내는 중에도 폼은 남겨 둔다. 떼어 내면 보내던 요청이 갈 곳을 잃는다. */}
      <form action={formAction} className={cn({ hidden: pending })}>
        <div className="mt-[152px] flex flex-col gap-[36px]">
          <LocationField
            value={places.departure?.label ?? null}
            placeholder="출발지 입력하기"
            onSearch={() => setSearching("departure")}
          >
            <span className="text-blue01">나</span>는 여기서 출발해요
          </LocationField>
          <LocationField
            value={places.spot?.label ?? null}
            placeholder="만날 곳 입력하기"
            onSearch={() => setSearching("spot")}
          >
            <span className="text-blue01">친구</span>를 만나는 곳은 여기예요
          </LocationField>
        </div>

        <input
          type="hidden"
          name="departureLabel"
          value={places.departure?.label ?? ""}
        />
        <input
          type="hidden"
          name="departureAddress"
          value={places.departure?.roadAddress ?? ""}
        />
        <input
          type="hidden"
          name="spotLabel"
          value={places.spot?.label ?? ""}
        />
        <input
          type="hidden"
          name="spotAddress"
          value={places.spot?.roadAddress ?? ""}
        />

        <Button
          type="submit"
          theme="blue"
          className={pinnedToBottom}
          disabled={!places.departure || !places.spot || pending}
        >
          경로 알아보기
        </Button>
      </form>

      {searching && (
        <Modal
          onClose={() => setSearching(null)}
          className="mb-0 mt-auto max-w-[767px] animate-slide-up rounded-t-xl"
        >
          <div className="flex h-[25px] w-full items-start justify-center">
            <Image
              src="/icons/slider-button.svg"
              width={46}
              height={6}
              alt=""
            />
          </div>
          <AddressSearch onPick={handlePick} />
        </Modal>
      )}
    </>
  )
}
