"use client"

import { useActionState, useState, type KeyboardEvent } from "react"

import { CapsuleShape } from "@/shared/ui/CapsuleShape"
import { SubmitButton } from "@/shared/ui/SubmitButton"

import { housePrize, PRIZE_MAX_LENGTH } from "../../gacha/gacha"
import { capsuleLook } from "../../gacha/ui/capsuleLook"
import { useErrorToast } from "../../ui/useErrorToast"
import type { TripStepResult } from "../trip"
import { registerPrize } from "../tripActions"

type PrizeStepProps = {
  meetingId: string
}

const initialResult: TripStepResult = { error: null }

const HOUSE_CAPSULES = ["yellow", "orange"] as const

/** 적는 칸과, 그 높이를 재는 안 보이는 글이 같은 모양이어야 줄바꿈이 맞는다. */
const writingStyle =
  "col-start-1 row-start-1 w-full whitespace-pre-wrap break-keep px-[16px] py-[14px] text-center font-display text-[22px] leading-[1.35] [overflow-wrap:anywhere]"

/** 가는 사람이 민트 캡슐에 조건을 바로 적어 넣는다. 아래 버튼을 눌러야 저장된다. */
export function PrizeStep({ meetingId }: PrizeStepProps) {
  const [result, formAction] = useActionState(registerPrize, initialResult)
  const [prize, setPrize] = useState("")

  useErrorToast(result)

  /**
   * 한 줄짜리 글이라 줄을 바꾸지 않고 키보드만 닫는다. 넣은 조건은 못 바꾸므로 Enter 로 저장하지 않는다.
   * 한글을 조합하는 중의 Enter 는 글자를 끝내는 것이다.
   */
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return
    event.preventDefault()
    event.currentTarget.blur()
  }

  return (
    <form action={formAction} className="flex flex-1 flex-col">
      <input type="hidden" name="meetingId" value={meetingId} />

      <div className="relative mx-auto my-auto flex aspect-square w-[min(356px,100%,40dvh)] items-center justify-center">
        <svg
          aria-hidden
          viewBox="0 0 200 200"
          className="absolute inset-0 h-full w-full"
        >
          <CapsuleShape
            x={100}
            y={100}
            r={100}
            tilt={0}
            {...capsuleLook.mint}
          />
        </svg>
        <div className="relative w-[280px] max-w-[calc(100vw-56px)] shrink-0">
          <label
            htmlFor="prize"
            className="mb-[8px] block text-center text-capsule"
          >
            캡슐에 넣을 조건
          </label>
          <div className="grid rounded-2xl border-2 border-capsule bg-white focus-within:ring-[3px] focus-within:ring-capsule/40">
            <span aria-hidden className={`${writingStyle} invisible`}>
              {prize || " "}
            </span>
            <textarea
              id="prize"
              name="prize"
              rows={1}
              value={prize}
              maxLength={PRIZE_MAX_LENGTH}
              placeholder="아이스크림 사 주기"
              enterKeyHint="done"
              onChange={(event) =>
                setPrize(event.target.value.replace(/\s*\n\s*/g, " "))
              }
              onKeyDown={handleKeyDown}
              className={`${writingStyle} resize-none overflow-hidden bg-transparent text-capsule outline-none placeholder:text-muted`}
            />
          </div>
        </div>
      </div>

      <div className="mb-[20px] mt-[12px]">
        <p className="text-capsule">같이 들어가는 캡슐</p>
        <ul className="mt-[6px] flex flex-wrap gap-x-[20px] gap-y-[6px]">
          {HOUSE_CAPSULES.map((color) => (
            <li
              key={color}
              className="flex items-center gap-[8px] font-bold text-capsule"
            >
              <svg aria-hidden viewBox="0 0 200 200" className="w-[34px]">
                <CapsuleShape
                  x={100}
                  y={100}
                  r={100}
                  tilt={color === "yellow" ? -14 : 12}
                  {...capsuleLook[color]}
                />
              </svg>
              {housePrize[color]}
            </li>
          ))}
        </ul>
      </div>

      <SubmitButton
        theme="capsule"
        className="w-full shrink-0"
        disabled={prize.trim() === ""}
      >
        캡슐에 넣기
      </SubmitButton>
    </form>
  )
}
