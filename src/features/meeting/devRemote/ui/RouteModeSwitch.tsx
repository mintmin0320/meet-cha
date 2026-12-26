"use client"

import { useSyncExternalStore } from "react"

import { cn } from "@/shared/lib/cn"

import { REAL_ROUTES_KEY, usesMockRoutes } from "../../trip/odsaySearch"

const listeners = new Set<() => void>()

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  window.addEventListener("storage", onChange)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener("storage", onChange)
  }
}

function setReal(real: boolean) {
  if (real) window.localStorage.setItem(REAL_ROUTES_KEY, "1")
  else window.localStorage.removeItem(REAL_ROUTES_KEY)
  for (const listener of [...listeners]) listener()
}

const modes = [
  { mock: true, name: "가짜 (한도 안 씀)" },
  { mock: false, name: "진짜 (한도 1회씩)" },
]

/**
 * 경로 조회를 가짜로 할지 진짜로 할지 이 브라우저에서 바꾼다. 다시 빌드하지 않아도 된다.
 * 특정 주소에서 나는 경로 문제를 볼 때 잠깐 진짜로 돌린다.
 */
export function RouteModeSwitch() {
  const mock = useSyncExternalStore(subscribe, usesMockRoutes, () => true)

  return (
    <div className="flex overflow-hidden rounded-lg bg-[#F4F4F4]">
      {modes.map((mode) => (
        <button
          key={mode.name}
          type="button"
          aria-pressed={mock === mode.mock}
          className={cn(
            "flex-1 px-[12px] py-[12px] text-sm font-bold",
            mock === mode.mock ? "bg-blue01 text-white" : "text-muted",
          )}
          onClick={() => setReal(!mode.mock)}
        >
          {mode.name}
        </button>
      ))}
    </div>
  )
}
