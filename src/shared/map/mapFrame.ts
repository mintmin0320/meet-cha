import type { Coordinates } from "@/shared/location/coordinates"

/**
 * 지도가 어디를 비출지 정하는 규칙.
 *
 * 지도는 올려 둔 표시를 비춘다. 다만 사용자가 지도를 손으로 옮긴 뒤에는
 * 표시가 움직여도 멋대로 따라가지 않는다 — 보던 곳을 빼앗지 않는다.
 */

/** 지도에 올리는 표시 하나. 무엇을 뜻하는지는 지도가 모른다 — 모양만 안다. */
export type MapMark = {
  id: string
  coordinates: Coordinates
  /** `dot` 은 움직이는 것(지금 위치), `pin` 은 정해진 자리 */
  look: "dot" | "pin"
}

export type MapFrame =
  /** 한 곳을 가운데에 두고 비춘다 */
  | { kind: "around"; at: Coordinates }
  /** 여러 곳이 한 화면에 들어오게 비춘다 */
  | { kind: "span"; points: Coordinates[] }

function isSamePoint(a: Coordinates, b: Coordinates): boolean {
  return a.longitude === b.longitude && a.latitude === b.latitude
}

/** 표시가 없으면 `fallback` 을, 하나면 그곳을, 여럿이면 모두가 들어오게 비춘다. */
export function frameOf(fallback: Coordinates, marks: MapMark[]): MapFrame {
  const points: Coordinates[] = []
  for (const { coordinates } of marks) {
    if (!points.some((point) => isSamePoint(point, coordinates)))
      points.push(coordinates)
  }

  if (points.length === 0) return { kind: "around", at: fallback }
  if (points.length === 1) return { kind: "around", at: points[0] }
  return { kind: "span", points }
}

export function isSameMarks(a: MapMark[], b: MapMark[]): boolean {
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

/**
 * 정해진 자리(`pin`)가 생기거나 사라지거나 옮겨졌는가.
 * `dot` 은 세지 않는다 — 움직이는 것이고, 위치를 잠깐 놓치면 사라졌다 다시 나타나기도 한다.
 */
function pinsChanged(shown: MapMark[], next: MapMark[]): boolean {
  const pinsOf = (marks: MapMark[]) =>
    marks.filter((mark) => mark.look === "pin")
  return !isSameMarks(pinsOf(shown), pinsOf(next))
}

/**
 * 표시가 바뀌었을 때 지도를 다시 맞출지 정한다.
 * `shown` 은 지금 지도에 올라 있는 표시고, 아직 아무것도 비춘 적이 없으면 `null` 이다.
 */
export function shouldReframe(
  shown: MapMark[] | null,
  next: MapMark[],
  movedByHand: boolean,
): boolean {
  if (shown === null) return true
  if (isSameMarks(shown, next)) return false
  // 표시가 다 사라졌으면(위치를 놓쳤다) 보던 곳에 그대로 둔다. 처음 정해 둔 곳으로 튀지 않는다.
  if (next.length === 0) return false
  // 자리를 새로 정한 건 사용자가 한 일이다. 손으로 옮겨 둔 지도라도 그곳을 보여 준다.
  if (pinsChanged(shown, next)) return true
  return !movedByHand
}
