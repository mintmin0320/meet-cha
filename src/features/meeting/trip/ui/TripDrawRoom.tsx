"use client"

import Image from "next/image"
import { useState } from "react"
import { useFormStatus } from "react-dom"

import { Button, pinnedToBottom } from "@/shared/ui/Button"

import type { CapsuleColor } from "../../gacha/gacha"
import { drawTripGacha } from "../tripActions"

import { BurdenAnalogy } from "./BurdenAnalogy"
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
}

type OpenCard = "note" | "result" | null

function DrawButton() {
  const { pending } = useFormStatus()

  return (
    <Button
      type="submit"
      theme="gradient"
      className={pinnedToBottom}
      disabled={pending}
    >
      RANDOM!
    </Button>
  )
}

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
}: TripDrawRoomProps) {
  const [openCard, setOpenCard] = useState<OpenCard>(
    draw ? "result" : note ? "note" : null,
  )

  return (
    <main className="h-full w-full bg-white pb-[96px] pt-[28px]">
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
        <form action={drawTripGacha}>
          <input type="hidden" name="meetingId" value={meetingId} />
          <DrawButton />
        </form>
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
