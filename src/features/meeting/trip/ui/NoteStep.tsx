"use client"

import Image from "next/image"
import { useActionState, useState } from "react"

import { cn } from "@/shared/lib/cn"
import { pinnedToBottom } from "@/shared/ui/Button"
import { SubmitButton } from "@/shared/ui/SubmitButton"

import { NOTE_MAX_LENGTH, type TripStepResult } from "../trip"
import { saveNote } from "../tripActions"

import { presetNotes } from "./noteCopy"
import { useErrorToast } from "../../ui/useErrorToast"

type NoteStepProps = {
  meetingId: string
}

const initialResult: TripStepResult = { error: null }

const rowStyle =
  "flex w-full items-center rounded-[10px] px-[16px] py-[20px] tracking-[-0.08px]"

/** 링크를 받을 사람에게 남길 한마디. 미리 적어 둔 것에서 고르거나 직접 적는다 — 둘 중 하나만. */
export function NoteStep({ meetingId }: NoteStepProps) {
  const [result, formAction] = useActionState(saveNote, initialResult)
  const [presetIndex, setPresetIndex] = useState<number | null>(null)
  const [writing, setWriting] = useState(false)
  const [custom, setCustom] = useState("")

  useErrorToast(result)

  const note = writing
    ? custom
    : presetIndex !== null
      ? presetNotes[presetIndex]
      : ""

  function choosePreset(index: number) {
    setPresetIndex(index)
    setWriting(false)
    setCustom("")
  }

  function startWriting() {
    setWriting(true)
    setPresetIndex(null)
  }

  return (
    <form action={formAction}>
      <input type="hidden" name="meetingId" value={meetingId} />
      <input type="hidden" name="note" value={note} />

      <ul className="mt-[28px] flex flex-col gap-[8px] pb-[96px]">
        {presetNotes.map((preset, index) => {
          const isSelected = presetIndex === index
          return (
            <li key={preset} className="rounded-[10px] border border-[#E8E8E8]">
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => choosePreset(index)}
                className={cn(rowStyle, "text-left", {
                  "border-[2px] border-[#D0DAFE] bg-[#F5F7FF] font-bold text-blue01":
                    isSelected,
                  "text-ink": !isSelected,
                })}
              >
                {preset}
              </button>
            </li>
          )
        })}
        <li className="rounded-[10px] border border-[#E8E8E8]">
          <button
            type="button"
            aria-pressed={writing}
            onClick={startWriting}
            className={cn(rowStyle, "gap-[8px] font-semibold", {
              "font-bold text-blue01": writing,
              "text-muted": !writing,
            })}
          >
            <Image
              src={writing ? "/icons/plus-blue.svg" : "/icons/plus-gray.svg"}
              width={20}
              height={20}
              alt=""
            />
            메시지 직접 작성하기
          </button>
        </li>
        {writing && (
          <li className="rounded-[10px] border border-[#D0DAFE]">
            <div className={rowStyle}>
              <input
                type="text"
                value={custom}
                maxLength={NOTE_MAX_LENGTH}
                autoFocus
                aria-label="직접 적는 한마디"
                onChange={(event) => setCustom(event.target.value)}
                className="w-full flex-grow font-semibold text-blue01 outline-none"
                placeholder="메시지를 입력하세요"
              />
            </div>
          </li>
        )}
      </ul>

      <SubmitButton
        theme="blue"
        className={pinnedToBottom}
        disabled={note.trim() === ""}
      >
        메시지 선택
      </SubmitButton>
    </form>
  )
}
