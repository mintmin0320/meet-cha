import type { Coordinates } from "@/shared/location/coordinates"

/**
 * 지도가 어디를 비출지 정하는 규칙.
 *
 * 지도는 표시 가운데 **하나**를 가까이에서 비춘다 — 그 자리가 맞는지 알아볼 수 있는 크기로.
 * 다만 사용자가 지도를 손으로 옮긴 뒤에는 표시가 움직여도 멋대로 따라가지 않는다.
 * 다시 비춰 달라고 하면(`round` 가 바뀌면) 그때는 간다.
 */

/** 지도에 올리는 표시 하나. 무엇을 뜻하는지는 지도가 모른다 — 모양만 안다. */
export type MapMark = {
  id: string
  coordinates: Coordinates
  /** `dot` 은 움직이는 것(지금 위치), `pin` 은 정해진 자리 */
  look: "dot" | "pin"
}

/** 지도가 비출 표시. */
export type MapFocus = {
  id: string
  /** 비춰 달라고 할 때마다 바뀌는 번호. 같은 표시를 다시 골라도 지도가 그리로 돌아간다 */
  round: number
}

/** 지도에 올라 있는 것 전부. */
export type MapScene = {
  marks: MapMark[]
  focus: MapFocus | null
}

function isSamePoint(a: Coordinates, b: Coordinates): boolean {
  return a.longitude === b.longitude && a.latitude === b.latitude
}

function isSameMarks(a: MapMark[], b: MapMark[]): boolean {
  return (
    a.length === b.length &&
    a.every((mark, index) => {
      const other = b[index]
      return (
        mark.id === other.id &&
        mark.look === other.look &&
        isSamePoint(mark.coordinates, other.coordinates)
      )
    })
  )
}

export function isSameScene(a: MapScene, b: MapScene): boolean {
  return (
    a.focus?.id === b.focus?.id &&
    a.focus?.round === b.focus?.round &&
    isSameMarks(a.marks, b.marks)
  )
}

/** 지도가 비출 자리. 비출 표시를 안 골랐거나 그 표시가 지도에 없으면 없다. */
export function focusPoint(scene: MapScene): Coordinates | null {
  const { focus, marks } = scene
  if (!focus) return null
  return marks.find((mark) => mark.id === focus.id)?.coordinates ?? null
}

/**
 * 지도를 `focusPoint` 로 옮길지 정한다.
 * `shown` 은 지금 지도에 올라 있는 것이고, 아직 아무것도 올린 적이 없으면 `null` 이다.
 */
export function shouldReframe(
  shown: MapScene | null,
  next: MapScene,
  movedByHand: boolean,
): boolean {
  const point = focusPoint(next)
  // 비출 표시가 없으면(위치를 놓쳤다) 보던 곳에 그대로 둔다.
  if (!point) return false
  if (shown === null) return true

  // 비춰 달라고 한 건 사용자가 한 일이다. 손으로 옮겨 둔 지도라도 그리로 간다.
  if (
    shown.focus?.id !== next.focus?.id ||
    shown.focus?.round !== next.focus?.round
  )
    return true

  const before = focusPoint(shown)
  if (before && isSamePoint(before, point)) return false
  // 비추던 표시가 움직였거나 다시 나타났다. 손으로 옮기기 전에만 따라간다.
  return !movedByHand
}
