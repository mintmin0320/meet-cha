"use client"

import Image from "next/image"
import { useActionState, useRef, useState } from "react"
import toast from "react-hot-toast"

import { cn } from "@/shared/lib/cn"
import { truncate } from "@/shared/lib/truncate"
import { Button, pinnedToBottom } from "@/shared/ui/Button"
import { Modal } from "@/shared/ui/Modal"

import { PRIZE_MAX_LENGTH } from "../../gacha/gacha"
import type { TripStepResult } from "../trip"
import { registerPrize } from "../tripActions"

import {
  GachaMachine,
  mintLabelPosition,
  mintLabelStyle,
} from "../../gacha/ui/GachaMachine"
import { useErrorToast } from "../../ui/useErrorToast"

type PrizeStepProps = {
  meetingId: string
}

const initialResult: TripStepResult = { error: null }

/**
 * 가는 사람이 뽑기에 넣을 조건을 적고 등록한다.
 * 민트 캡슐의 이름표를 눌러 적고, 아래 버튼으로 등록해야 저장된다.
 */
export function PrizeStep({ meetingId }: PrizeStepProps) {
  const [result, formAction, pending] = useActionState(
    registerPrize,
    initialResult,
  )
  const [prize, setPrize] = useState("")
  const [writing, setWriting] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useErrorToast(result)

  function handleAdd() {
    const value = inputRef.current?.value.trim() ?? ""
    if (value === "") {
      toast.error("조건을 적어 주세요!")
      return
    }
    setPrize(value)
    setWriting(false)
  }

  return (
    <>
      <div className="mt-[12px]">
        <GachaMachine
          mintSlot={
            <button
              type="button"
              aria-label="뽑기에 넣을 조건 적기"
              className={cn(
                mintLabelPosition,
                prize
                  ? mintLabelStyle
                  : "flex h-[42px] w-[114px] items-center justify-center gap-[6px] rounded-[10px] bg-[#5EC7B9] text-sm font-bold text-white",
              )}
              onClick={() => setWriting(true)}
            >
              {prize ? truncate(prize, 8) : "＋ 조건 추가"}
            </button>
          }
        />
      </div>

      <form action={formAction}>
        <input type="hidden" name="meetingId" value={meetingId} />
        <input type="hidden" name="prize" value={prize} />
        <Button
          type="submit"
          theme="blue"
          className={pinnedToBottom}
          disabled={prize === "" || pending}
        >
          {pending ? (
            <Image
              src="/icons/spinner.webp"
              alt="등록하는 중"
              width={40}
              height={40}
              unoptimized
            />
          ) : (
            "뽑기 등록하기"
          )}
        </Button>
      </form>

      {writing && (
        <Modal
          onClose={() => setWriting(false)}
          backdropClassName="bg-[#202020]/90"
          className="flex max-w-[500px] flex-col items-center bg-transparent"
        >
          <div className="w-full text-end">
            <button type="button" onClick={() => setWriting(false)}>
              <Image
                src="/icons/close-modal.svg"
                width={30}
                height={30}
                alt="닫기"
              />
            </button>
          </div>
          <p className="mb-[42px] text-center text-xl font-bold tracking-[-0.04px] text-white">
            받고 싶은 조건을 추가해 주세요.
          </p>
          <div className="relative h-[360px] w-[360px] max-w-full">
            <Image
              src="/gacha/capsule-input.svg"
              width={360}
              height={360}
              alt=""
              priority
            />
            <input
              type="text"
              ref={inputRef}
              defaultValue={prize}
              maxLength={PRIZE_MAX_LENGTH}
              autoFocus
              aria-label="뽑기에 넣을 조건"
              onKeyDown={(event) => {
                if (event.key === "Enter") handleAdd()
              }}
              className="absolute left-1/2 top-[37.1%] h-[83px] w-[226px] -translate-x-1/2 -translate-y-1/2 rounded-[18px] border p-[20px] text-center text-[27px] font-bold tracking-[-0.54px] text-mint01 outline-none"
            />
          </div>
          <Button
            type="button"
            theme="mint"
            className={pinnedToBottom}
            onClick={handleAdd}
          >
            뽑기에 넣기
          </Button>
        </Modal>
      )}
    </>
  )
}
