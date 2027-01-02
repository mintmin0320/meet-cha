"use client"

import type { ComponentProps } from "react"
import { useFormStatus } from "react-dom"

import { Button } from "./Button"

type SubmitButtonProps = Omit<ComponentProps<typeof Button>, "type" | "pending">

/** 폼을 보내는 버튼. 답이 올 때까지 스스로 기다리는 표시를 낸다. 폼 안에 둬야 한다. */
export function SubmitButton(props: SubmitButtonProps) {
  const { pending } = useFormStatus()

  return <Button type="submit" pending={pending} {...props} />
}
