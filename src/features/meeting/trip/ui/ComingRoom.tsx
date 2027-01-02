import type { Coordinates } from "@/shared/location/coordinates"
import { Button } from "@/shared/ui/Button"

import type { CapsuleColor } from "../../gacha/gacha"
import { Capsule } from "../../gacha/ui/Capsule"
import { formatElapsed } from "../../liveTrip/liveTrip"
import { DistanceHeadline } from "../../liveTrip/ui/DistanceHeadline"
import { LiveTripMap } from "../../liveTrip/ui/LiveTripMap"

import { CapsulePile } from "./CapsuleRow"
import { DrawForm } from "./DrawForm"
import {
  PrizeRow,
  Receipt,
  ReceiptDivider,
  ReceiptNote,
  ReceiptRow,
} from "./Receipt"

type ComingRoomProps = {
  meetingId: string
  durationMinutes: number
  fareWon: number
  note: string | null
  draw: { capsule: CapsuleColor; prize: string } | null
  remainingMeters: number | null
  staleMinutes: number | null
  /** 만날 곳의 짧은 이름과 좌표 */
  spotName: string | null
  spot: Coordinates | null
  travelerAt: Coordinates | null
  onShowResult: () => void
}

/**
 * 친구가 오는 동안 기다리는 사람이 보는 화면. 남은 거리가 가장 크고, 갚을 것이 같이 보인다.
 * 지도만 본다 — 자기 위치를 묻지 않는다.
 */
export function ComingRoom({
  meetingId,
  durationMinutes,
  fareWon,
  note,
  draw,
  remainingMeters,
  staleMinutes,
  spotName,
  spot,
  travelerAt,
  onShowResult,
}: ComingRoomProps) {
  return (
    <main className="flex min-h-dvh w-full flex-col overflow-hidden bg-blue01 pt-[clamp(20px,6dvh,56px)]">
      <div className="px-[20px]">
        <DistanceHeadline
          title="친구가 고생하며 오고 있어요"
          meters={remainingMeters}
          unknown="위치를 확인하고 있어요"
        >
          {remainingMeters !== null && (
            <p>{spotName ?? "만날 곳"}까지 남은 직선 거리</p>
          )}
          {staleMinutes !== null && (
            <p className="text-white">
              {staleMinutes}분 전에 마지막으로 확인됐어요
            </p>
          )}
        </DistanceHeadline>
      </div>
      {draw ? <Hill color={draw.capsule} /> : <div className="h-[20px]" />}
      <div
        className={`flex flex-1 flex-col ${draw ? "bg-deep px-[20px] pb-[10px]" : ""}`}
      >
        <div className={draw ? undefined : "px-[20px]"}>
          <Receipt>
            {spot && (
              <>
                <LiveTripMap
                  traveler={travelerAt}
                  spot={spot}
                  travelerName="친구"
                  whenTravelerMissing="showSpot"
                  className="h-[min(200px,26dvh)]"
                />
                <ReceiptDivider />
              </>
            )}
            <PrizeRow prize={draw?.prize ?? null} />
            <ReceiptDivider />
            <dl>
              <ReceiptRow label="고생">
                <span className="whitespace-nowrap">
                  {formatElapsed(durationMinutes)} ·
                </span>{" "}
                <span className="whitespace-nowrap">
                  {fareWon.toLocaleString("ko-KR")}원
                </span>
              </ReceiptRow>
            </dl>
            {note && (
              <div className="mt-[10px]">
                <ReceiptNote label="친구가 남긴 한마디">{note}</ReceiptNote>
              </div>
            )}
          </Receipt>
        </div>
        {draw ? (
          <div className="mt-auto pt-[20px]">
            {" "}
            <Button
              type="button"
              theme="lift"
              className="w-full"
              onClick={onShowResult}
            >
              결과 다시 보기
            </Button>
          </div>
        ) : (
          <CapsulePile>
            <DrawForm meetingId={meetingId} />
          </CapsulePile>
        )}
      </div>
    </main>
  )
}

/** 언덕을 구르는 캡슐. 꾸밈이다 — 얼마나 왔는지를 뜻하지 않는다(출발 지점을 짐작할 수 있게 된다). */
function Hill({ color }: { color: CapsuleColor }) {
  return (
    <div aria-hidden className="relative mt-[20px] h-[150px] shrink-0">
      <svg
        viewBox="0 0 390 150"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <path
          d="M0 118C90 116 120 66 200 64S310 24 390 12V151H0Z"
          className="fill-deep"
        />
        <path
          d="M0 118C90 116 120 66 200 64S310 24 390 12"
          fill="none"
          stroke="#fff"
          strokeWidth="4"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <svg
        viewBox="0 0 40 60"
        className="absolute left-[86%] top-[-28px] h-[60px] w-[40px]"
      >
        <path d="M4 4L38 15L4 27Z" fill="#FFD45C" />
        <path d="M2 2V58" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <div className="absolute left-[22%] top-[6px] w-[84px] animate-climb motion-reduce:animate-none">
        <Capsule color={color} tilt={40} className="w-full" />
      </div>
    </div>
  )
}
