"use client"

import { useSyncExternalStore, type ReactNode } from "react"
import { createPortal } from "react-dom"

import { cn } from "@/shared/lib/cn"

type ModalProps = {
  onClose: () => void
  children: ReactNode
  /** 내용 상자에 덧붙일 모양 */
  className?: string
  /** 바탕(가림막)에 덧붙일 모양. 안 주면 반투명 검정 */
  backdropClassName?: string
}

const subscribeNothing = () => () => {}

/**
 * 화면 위에 띄우는 상자. body 바로 아래에 그려서 어느 화면에서 띄워도 맨 위에 온다.
 * 바탕을 누르면 닫힌다. 열고 닫는 상태는 띄우는 쪽이 들고 있는다.
 */
export function Modal({
  onClose,
  children,
  className,
  backdropClassName,
}: ModalProps) {
  // 서버에는 body 가 없다. 브라우저에서 처음 그릴 때부터만 띄운다.
  const inBrowser = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  )
  if (!inBrowser) return null

  return createPortal(
    <div
      className={cn(
        "fixed left-0 top-0 z-50 flex h-full w-full items-center justify-center",
        backdropClassName ?? "bg-black/50",
      )}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={cn("relative w-full bg-white p-[16px]", className)}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}
