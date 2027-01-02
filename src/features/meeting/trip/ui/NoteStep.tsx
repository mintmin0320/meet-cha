"use client"

import { Check, Pencil } from "lucide-react"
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
  "flex min-h-[60px] w-full items-center gap-[10px] break-keep rounded-2xl border-2 bg-white px-[16px] py-[14px]"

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

      <ul className="mt-[20px] flex flex-col gap-[10px] pb-[96px]">
        {presetNotes.map((preset, index) => {
          const isSelected = presetIndex === index
          return (
            <li key={preset}>
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => choosePreset(index)}
                className={cn(
                  rowStyle,
                  "text-left text-ink",
                  isSelected
                    ? "border-blue01 font-semibold"
                    : "border-transparent",
                )}
              >
                {preset}
                {isSelected && (
                  <Check
                    size={22}
                    aria-hidden
                    className="ml-auto shrink-0 text-blue01"
                  />
                )}
              </button>
            </li>
          )
        })}
        <li>
          <button
            type="button"
            aria-pressed={writing}
            onClick={startWriting}
            className="flex min-h-[48px] items-center gap-[8px] px-[16px] font-semibold text-blue01"
          >
            <Pencil size={20} aria-hidden />
            직접 적기
          </button>
        </li>
        {writing && (
          <li>
            <div className={cn(rowStyle, "border-blue01")}>
              <input
                type="text"
                value={custom}
                maxLength={NOTE_MAX_LENGTH}
                autoFocus
                aria-label="직접 적는 한마디"
                onChange={(event) => setCustom(event.target.value)}
                className="w-full flex-grow bg-transparent font-semibold text-ink outline-none"
                placeholder="하고 싶은 말을 적어 주세요"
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
        영수증에 적기
      </SubmitButton>
    </form>
  )
}
