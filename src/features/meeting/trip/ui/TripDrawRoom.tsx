"use client"

import { useState } from "react"

import type { Coordinates } from "@/shared/location/coordinates"
import { Button } from "@/shared/ui/Button"

import type { CapsuleColor } from "../../gacha/gacha"
import { formatDistance, type LiveTripPhase } from "../../liveTrip/liveTrip"
import { LiveTripMap } from "../../liveTrip/ui/LiveTripMap"

import type { Transport } from "../trip"

import { BurdenTotal } from "./BurdenTotal"
import { aboveCapsules, CapsulePile } from "./CapsuleRow"
import { DrawForm } from "./DrawForm"
import { CapsuleCardModal } from "../../gacha/ui/CapsuleCardModal"
import {
  BurdenRows,
  Receipt,
  ReceiptDivider,
  ReceiptNote,
  ReceiptTitle,
} from "./Receipt"

type TripDrawRoomProps = {
  meetingId: string
  /** 아직 경로를 고르지 않았으면 빈 목록 */
  transports: Transport[]
  durationMinutes: number
  fareWon: number
  transferCount: number
  /** 가는 사람이 영수증을 다 썼는가. 그 전에는 뽑을 수 없다 */
  ready: boolean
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

/**
 * 링크를 받은 사람의 화면. 친구의 고생 영수증을 보고, 거기 적힌 한마디를 읽고, 뽑는다.
 * 뽑은 뒤 돌아오면 결과가 먼저 뜬다.
 */
export function TripDrawRoom({
  meetingId,
  transports,
  durationMinutes,
  fareWon,
  transferCount,
  ready,
  note,
  draw,
  live,
  remainingMeters,
  spot,
  travelerAt,
  staleMinutes,
}: TripDrawRoomProps) {
  const [showsResult, setShowsResult] = useState(draw !== null)
  const burden = { transports, durationMinutes, fareWon, transferCount }

  return (
    <main className="flex min-h-dvh w-full flex-col overflow-hidden bg-blue01 pt-[clamp(20px,6dvh,48px)]">
      {liveNotice[live] && (
        <p
          role="status"
          className="mx-[20px] mb-[16px] rounded-lg bg-white px-[16px] py-[12px] text-center font-bold text-blue01"
        >
          {liveNotice[live]}
          {remainingMeters !== null && (
            <span className="mt-[4px] block text-sm font-normal text-ink">
              남은 거리{" "}
              <span data-remaining-meters={Math.round(remainingMeters)}>
                {formatDistance(remainingMeters)}
              </span>
            </span>
          )}
          {staleMinutes !== null && (
            <span className="mt-[4px] block text-sm font-normal text-muted">
              {staleMinutes}분 전에 마지막으로 확인됐어요
            </span>
          )}
        </p>
      )}
      {/* 받는 사람은 지도만 본다 — 자기 위치를 묻지 않는다. */}
      {live === "onTheWay" && spot && (
        <div className="mx-[20px] mb-[16px]">
          <LiveTripMap
            traveler={travelerAt}
            spot={spot}
            travelerName="친구"
            whenTravelerMissing="showSpot"
            className="h-[min(200px,24dvh)]"
          />
        </div>
      )}
      <div className="px-[20px]">
        <Receipt fromSlot={!ready}>
          <ReceiptTitle caption="친구가 나를 만나러 오는 값">
            고생 영수증
          </ReceiptTitle>
          <ReceiptDivider />
          {transports.length > 0 ? (
            <BurdenRows burden={burden} />
          ) : (
            <p className="break-keep text-center text-muted">
              어떤 길로 올지 고르고 있어요
            </p>
          )}
          {ready && (
            <>
              <ReceiptDivider />
              <BurdenTotal
                durationMinutes={durationMinutes}
                fareWon={fareWon}
              />
            </>
          )}
          {note && (
            <>
              <ReceiptDivider />
              <ReceiptNote label="친구가 남긴 한마디">{note}</ReceiptNote>
            </>
          )}
          {draw && (
            <>
              <ReceiptDivider />
              <ReceiptNote label="갚을 것">{draw.prize}</ReceiptNote>
            </>
          )}
        </Receipt>
      </div>

      {ready ? (
        <CapsulePile>
          {draw ? (
            <Button
              type="button"
              theme="yellow"
              className={aboveCapsules}
              onClick={() => setShowsResult(true)}
            >
              결과 다시 보기
            </Button>
          ) : (
            <DrawForm meetingId={meetingId} place="receipt" />
          )}
        </CapsulePile>
      ) : (
        <div role="status" className="px-[20px] py-[48px] text-center">
          <p className="break-keep text-lg font-bold text-white">
            친구가 영수증을 마저 쓰고 있어요
          </p>
          <p className="break-keep text-mist">
            다 쓰면 이 화면에서 바로 열려요.
          </p>
        </div>
      )}

      {showsResult && draw && (
        <CapsuleCardModal
          tone={draw.capsule}
          heading="뽑기 결과"
          text={draw.prize}
          onClose={() => setShowsResult(false)}
        />
      )}
    </main>
  )
}
