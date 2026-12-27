"use client"

import { useState, useSyncExternalStore, useTransition } from "react"

import { nudge, type NudgeDirection } from "@/shared/location/fakeLocation"
import {
  currentFakeLocation,
  setFakeLocation,
  subscribeFakeLocation,
} from "@/shared/location/fakeLocationBrowser"

import { locatePlace } from "../../trip/tripActions"

const fieldStyle =
  "w-full rounded-lg bg-[#F4F4F4] p-[16px] text-sm text-ink outline-none"
const buttonStyle =
  "rounded-lg bg-[#E5EBFF] px-[12px] py-[14px] text-sm font-bold text-blue01 disabled:bg-[#F4F4F4] disabled:text-muted"

const directions: { direction: NudgeDirection; name: string }[] = [
  { direction: "north", name: "북" },
  { direction: "south", name: "남" },
  { direction: "west", name: "서" },
  { direction: "east", name: "동" },
]
const strides = [50, 200]

/** 같은 자리면 같은 글자다 — 구독하는 쪽이 바뀐 때에만 다시 그린다. */
function snapshot(): string {
  const at = currentFakeLocation()
  return at ? `${at.longitude},${at.latitude}` : ""
}

/**
 * 이 브라우저의 가짜 위치를 정한다. 주소를 적어 그곳에 서고, 거기서 조금씩 움직인다.
 * 위치를 쓰는 화면(다른 탭 포함)은 다시 열지 않아도 새 자리를 받는다.
 */
export function FakeLocationControl() {
  const at = useSyncExternalStore(subscribeFakeLocation, snapshot, () => "")
  const [address, setAddress] = useState("서울 중구 세종대로 110")
  const [notFound, setNotFound] = useState(false)
  const [locating, startLocating] = useTransition()

  function standAtAddress() {
    startLocating(async () => {
      const found = await locatePlace(address)
      setNotFound(!found)
      if (found) setFakeLocation(found)
    })
  }

  function move(direction: NudgeDirection, meters: number) {
    const from = currentFakeLocation()
    if (from) setFakeLocation(nudge(from, direction, meters))
  }

  return (
    <div className="flex flex-col gap-[12px]">
      <p
        role="status"
        data-fake-location={at}
        className="rounded-lg bg-[#F5F7FF] p-[12px] text-sm text-ink"
      >
        {at ? `지금 가짜 위치: ${at}` : "꺼져 있어요 — 진짜 위치를 써요"}
      </p>

      <label className="flex flex-col gap-[6px] text-xs text-muted">
        설 곳의 주소 (진짜로 좌표를 조회해요)
        <input
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          className={fieldStyle}
        />
      </label>
      {notFound && (
        <p className="text-sm text-[#D64545]">
          그 주소의 좌표를 찾지 못했어요.
        </p>
      )}
      <button
        type="button"
        className={buttonStyle}
        disabled={locating}
        onClick={standAtAddress}
      >
        여기에 서기
      </button>

      {strides.map((meters) => (
        <div key={meters} className="grid grid-cols-4 gap-[8px]">
          {directions.map(({ direction, name }) => (
            <button
              key={direction}
              type="button"
              className={buttonStyle}
              disabled={!at}
              onClick={() => move(direction, meters)}
            >
              {name} {meters}m
            </button>
          ))}
        </div>
      ))}

      <button
        type="button"
        className="w-full rounded-lg bg-[#F4F4F4] px-[12px] py-[14px] text-sm font-bold text-ink"
        disabled={!at}
        onClick={() => setFakeLocation(null)}
      >
        가짜 위치 끄기
      </button>
    </div>
  )
}
