"use client"

import { LocateFixed, MapPin } from "lucide-react"
import Image from "next/image"
import { useActionState, useState } from "react"

import { cn } from "@/shared/lib/cn"
import type { Coordinates } from "@/shared/location/coordinates"
import { AddressSearch, type PickedAddress } from "@/shared/ui/AddressSearch"
import { Button, pinnedToBottom } from "@/shared/ui/Button"
import { Modal } from "@/shared/ui/Modal"
import { PrivacyLink } from "@/shared/privacy/PrivacyLink"

import { searchOdsay } from "../odsaySearch"
import type { MapSubject } from "../mapSubject"
import type { TripStepResult } from "../trip"
import { locatePlace, locateTripEnds, startTrip } from "../tripActions"

import { CurrentPlaceOffer } from "./CurrentPlaceOffer"
import { LocationField } from "./LocationField"
import { routeSearchError } from "./routeCopy"
import { RouteSearching } from "./RouteSearching"
import { TripStartMap, type MapAsk } from "./TripStartMap"
import { useCurrentPlace } from "./useCurrentPlace"
import { useErrorToast } from "../../ui/useErrorToast"

type FieldName = "departure" | "spot"

/** 좌표는 현재 위치로 채운 출발 지점에만 있다. 주소 검색으로 고른 곳의 좌표는 서버가 구한다. */
type StartPlace = PickedAddress & { coordinates?: Coordinates }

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

/** 출발 지점과 만날 곳을 정하고 경로를 알아보러 간다. 출발 지점은 지금 있는 곳으로도 채울 수 있다. */
export function TripStartForm() {
  const [result, formAction, pending] = useActionState(
    findRoutesAndStart,
    initialResult,
  )
  const [places, setPlaces] = useState<Record<FieldName, StartPlace | null>>({
    departure: null,
    spot: null,
  })
  const [searching, setSearching] = useState<FieldName | null>(null)
  /** 지도에 올리려고 찾아 둔 좌표. 주소별로 모아 둬서 늦게 온 답이 다른 주소의 자리를 차지하지 못한다. */
  const [located, setLocated] = useState<Record<string, Coordinates>>({})
  const [mapAsk, setMapAsk] = useState<MapAsk>({ subject: "me", round: 0 })

  const here = useCurrentPlace()
  const startsFromHere = places.departure?.coordinates !== undefined

  useErrorToast(result)

  /** 지도에 그것을 보여 달라고 한다. 방금 정한 자리가 맞는지 바로 확인하게 하려는 것이다. */
  function lookAt(subject: MapSubject) {
    setMapAsk((prev) => ({ subject, round: prev.round + 1 }))
  }

  function handlePick(address: PickedAddress) {
    if (searching) setPlaces((prev) => ({ ...prev, [searching]: address }))
    setSearching(null)

    // 만날 곳은 고르자마자 지도에 올려 보여 준다. 좌표를 못 찾으면 지도에만 안 보일 뿐 나머지는 그대로다.
    if (searching !== "spot") return
    if (address.roadAddress in located) {
      lookAt("spot")
      return
    }
    locatePlace(address.roadAddress)
      .then((coordinates) => {
        if (!coordinates) return
        setLocated((prev) => ({ ...prev, [address.roadAddress]: coordinates }))
        lookAt("spot")
      })
      .catch(() => {})
  }

  return (
    <>
      {pending && <RouteSearching />}
      {/* 보내는 중에도 폼은 남겨 둔다. 떼어 내면 보내던 요청이 갈 곳을 잃는다. */}
      <form action={formAction} className={cn({ hidden: pending })}>
        <div className="mt-[16px]">
          <TripStartMap
            spot={
              places.spot ? (located[places.spot.roadAddress] ?? null) : null
            }
            ask={mapAsk}
            onAsk={lookAt}
          />
        </div>
        {/* 아래 여백은 바닥에 붙은 버튼의 자리다. */}
        <div className="pb-[96px] pt-[16px]">
          <div className="rounded-2xl bg-white px-[16px] py-[4px]">
            <LocationField
              icon={LocateFixed}
              name={startsFromHere ? "출발 · 지금 계신 곳" : "출발"}
              value={places.departure?.label ?? null}
              placeholder="출발지 입력하기"
              onSearch={() => setSearching("departure")}
            />
            {here.status === "found" && !startsFromHere && (
              <CurrentPlaceOffer
                label={here.place.label}
                rough={here.rough}
                onStartHere={() => {
                  setPlaces((prev) => ({ ...prev, departure: here.place }))
                  lookAt("me")
                }}
              />
            )}
            <div className="ml-[34px] h-px bg-line" />
            <LocationField
              icon={MapPin}
              name="만날 곳"
              value={places.spot?.label ?? null}
              placeholder="만날 곳 입력하기"
              onSearch={() => setSearching("spot")}
            />
          </div>
          {/* 고른 것은 이 화면에만 있어 나갔다 오면 사라진다. 고르기 전에만 길을 낸다. */}
          {!places.departure && !places.spot && (
            <PrivacyLink className="mt-[8px]" />
          )}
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
          name="departureLongitude"
          value={places.departure?.coordinates?.longitude ?? ""}
        />
        <input
          type="hidden"
          name="departureLatitude"
          value={places.departure?.coordinates?.latitude ?? ""}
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
          className="mb-0 mt-auto max-w-[767px] animate-slide-up rounded-t-2xl"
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
