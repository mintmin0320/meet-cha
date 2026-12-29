"use client"

import Image from "next/image"
import { useState } from "react"

import type { Coordinates } from "@/shared/location/coordinates"
import { Button, pinnedToBottom } from "@/shared/ui/Button"

import type { CapsuleColor } from "../../gacha/gacha"
import { formatDistance, type LiveTripPhase } from "../../liveTrip/liveTrip"
import { LiveTripMap } from "../../liveTrip/ui/LiveTripMap"

import { BurdenAnalogy } from "./BurdenAnalogy"
import { DrawForm } from "./DrawForm"
import { CapsuleCardModal } from "../../gacha/ui/CapsuleCardModal"
import { GachaMachine } from "../../gacha/ui/GachaMachine"

type TripDrawRoomProps = {
  meetingId: string
  durationMinutes: number
  fareWon: number
  /** 걸린 조건. 가는 사람이 아직 등록하지 않았으면 null */
  prize: string | null
  /** 가는 사람이 남긴 한마디 */
  note: string | null
  /** 이미 뽑았으면 그 결과 */
  draw: { capsule: CapsuleColor; prize: string } | null
  /** 가는 사람이 출발했는지, 끝났는지. 도착한 뒤에는 이 화면 대신 도착 화면이 뜬다 */
  live: LiveTripPhase
  /** 가는 사람이 만날 곳까지 남긴 거리(m). 가는 중이고 위치가 왔을 때만 */
  remainingMeters: number | null
  /** 만날 곳의 좌표. 가는 중일 때만 */
  spot: Coordinates | null
  /** 가는 사람의 지금 좌표. 출발한 자리 근처라 서버가 가렸으면 없다 */
  travelerAt: Coordinates | null
  /** 가는 사람의 위치가 한동안 안 왔으면, 마지막으로 확인된 지 몇 분인지 */
  staleMinutes: number | null
}

/** 약속 당일에 맨 위에 뜨는 한 줄. 출발 전에는 없다. 도착은 도착 화면이 맡는다. */
const liveNotice: Partial<Record<LiveTripPhase, string>> = {
  onTheWay: "오고 있어요",
  ended: "공유가 끝났어요",
}

type OpenCard = "note" | "result" | null

/**
 * 링크를 받은 사람의 화면. 친구가 얼마나 멀리 오는지 보고, 남긴 한마디를 읽고, 뽑는다.
 * 들어오면 한마디가 먼저 뜨고, 뽑은 뒤 돌아오면 결과가 뜬다.
 */
export function TripDrawRoom({
  meetingId,
  durationMinutes,
  fareWon,
  prize,
  note,
  draw,
  live,
  remainingMeters,
  spot,
  travelerAt,
  staleMinutes,
}: TripDrawRoomProps) {
  const [openCard, setOpenCard] = useState<OpenCard>(
    draw ? "result" : note ? "note" : null,
  )

  return (
    <main className="h-full w-full bg-white pb-[96px] pt-[28px]">
      {liveNotice[live] && (
        <p
          role="status"
          className="mx-[16px] mb-[16px] rounded-[10px] bg-[#E5EBFF] px-[16px] py-[12px] text-center font-bold text-blue01"
        >
          {liveNotice[live]}
          {remainingMeters !== null && (
            <span className="mt-[4px] block text-[14px] font-normal text-ink">
              남은 거리{" "}
              <span data-remaining-meters={Math.round(remainingMeters)}>
                {formatDistance(remainingMeters)}
              </span>
            </span>
          )}
          {staleMinutes !== null && (
            <span className="mt-[4px] block text-[14px] font-normal text-muted">
              {staleMinutes}분 전에 마지막으로 확인됐어요
            </span>
          )}
        </p>
      )}
      {/* 받는 사람은 지도만 본다 — 자기 위치를 묻지 않는다. */}
      {live === "onTheWay" && spot && (
        <div className="mx-[16px] mb-[16px]">
          <LiveTripMap
            traveler={travelerAt}
            spot={spot}
            travelerName="친구"
            whenTravelerMissing="showSpot"
            className="h-[min(200px,24dvh)]"
          />
        </div>
      )}
      <BurdenAnalogy
        whose="친구의"
        durationMinutes={durationMinutes}
        fareWon={fareWon}
      />
      <div className="mt-[12px]">
        <GachaMachine prizeLabel={prize ?? undefined}>
          {note && (
            <button
              type="button"
              aria-label="친구가 남긴 한마디 보기"
              className="absolute right-[8%] top-[2%] flex h-[40px] w-[40px] items-center justify-center rounded-full bg-[#F8D169]"
              onClick={() => setOpenCard("note")}
            >
              <Image src="/icons/message.svg" alt="" width={28} height={28} />
            </button>
          )}
        </GachaMachine>
      </div>

      {draw ? (
        <Button
          type="button"
          theme="blue"
          className={pinnedToBottom}
          onClick={() => setOpenCard("result")}
        >
          결과 다시 보기
        </Button>
      ) : prize ? (
        <DrawForm meetingId={meetingId} />
      ) : (
        <Button
          type="button"
          theme="gradient"
          className={pinnedToBottom}
          disabled
        >
          친구가 뽑기를 준비하고 있어요
        </Button>
      )}

      {openCard === "note" && note && (
        <CapsuleCardModal
          tone="plain"
          heading="친구가 남긴 한마디 ✍🏻"
          text={note}
          onClose={() => setOpenCard(null)}
        />
      )}
      {openCard === "result" && draw && (
        <CapsuleCardModal
          tone={draw.capsule}
          heading="🎊 뽑기 결과 🎊"
          text={draw.prize}
          onClose={() => setOpenCard(null)}
        />
      )}
    </main>
  )
}
