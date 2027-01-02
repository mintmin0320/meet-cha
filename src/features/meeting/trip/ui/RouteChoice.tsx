"use client"

import { useActionState, useState } from "react"

import { pinnedToBottom } from "@/shared/ui/Button"
import { SubmitButton } from "@/shared/ui/SubmitButton"

import type { Route, TripStepResult } from "../trip"
import { chooseRoute } from "../tripActions"

import { RouteCard } from "./RouteCard"
import { useErrorToast } from "../../ui/useErrorToast"

type RouteChoiceProps = {
  meetingId: string
  routes: Route[]
  /** 앞서 골라 둔 경로가 있으면 그걸 고른 채로 연다. */
  selectedRouteId: string | null
}

const initialResult: TripStepResult = { error: null }

/** 경로 후보 가운데 하나를 고른다. */
export function RouteChoice({
  meetingId,
  routes,
  selectedRouteId,
}: RouteChoiceProps) {
  const [result, formAction] = useActionState(chooseRoute, initialResult)
  const [routeId, setRouteId] = useState(selectedRouteId)

  useErrorToast(result)

  return (
    <form action={formAction}>
      <input type="hidden" name="meetingId" value={meetingId} />
      <input type="hidden" name="routeId" value={routeId ?? ""} />

      <ul className="mt-[20px] flex flex-col gap-[10px] pb-[96px]">
        {routes.map((route) => (
          <li key={route.id}>
            <button
              type="button"
              className="w-full text-left"
              aria-pressed={routeId === route.id}
              onClick={() => setRouteId(route.id)}
            >
              <RouteCard route={route} isSelected={routeId === route.id} />
            </button>
          </li>
        ))}
      </ul>

      <SubmitButton
        theme="blue"
        className={pinnedToBottom}
        disabled={routeId === null}
      >
        이 길로 갈게요
      </SubmitButton>
    </form>
  )
}
