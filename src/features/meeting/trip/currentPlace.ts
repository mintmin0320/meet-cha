import { distanceMeters, type Coordinates } from "@/shared/location/coordinates"
import type {
  LocationFix,
  LocationState,
  LocationStore,
} from "@/shared/location/locationStore"

/**
 * 지금 있는 곳 — 현재 위치를 주소로 바꿔, 출발 지점으로 삼을 수 있는 장소로 내놓는다.
 *
 * 위치는 1초에도 여러 번 바뀌지만 주소는 그렇지 않다. 그래서 조회는 처음 한 번,
 * 그 뒤로는 눈에 띄게 움직였을 때만 한다.
 */

/** 오차가 이보다 크면 「정확하지 않을 수 있다」고 알린다. */
export const ROUGH_ACCURACY_METERS = 200
/** 오차가 이보다 크면 다른 동네일 수 있어 출발 지점으로 내놓지 않는다. */
export const UNUSABLE_ACCURACY_METERS = 1000
/** 주소를 조회한 자리에서 이만큼 벗어나면 다시 조회한다. */
export const RELOOKUP_DISTANCE_METERS = 50

/** 주소 조회가 돌려주는 것. `label` 은 화면에 보이는 한 줄이다. */
export type PlaceName = {
  label: string
  roadAddress: string
}

export type CurrentPlace =
  /** 내놓을 곳이 없다 — 위치를 못 쓰거나, 너무 부정확하거나, 그 자리의 주소가 없다 */
  | { status: "none" }
  /** 위치는 받았고 주소를 찾는 중이다 */
  | { status: "looking" }
  | {
      status: "found"
      place: PlaceName & { coordinates: Coordinates }
      /** 위치가 정확하지 않을 수 있다 */
      rough: boolean
    }

/** 좌표를 주소로 바꾸는 수단. 주소가 없거나 조회가 실패하면 null. */
export type DescribePlace = (
  coordinates: Coordinates,
) => Promise<PlaceName | null>

export type CurrentPlaceStore = {
  subscribe(onChange: () => void): () => void
  getSnapshot(): CurrentPlace
  getServerSnapshot(): CurrentPlace
}

const NONE: CurrentPlace = { status: "none" }
const LOOKING: CurrentPlace = { status: "looking" }

/** 출발 지점으로 삼을 만한 위치만 남긴다. */
export function usableFix(location: LocationState): LocationFix | null {
  if (location.permission !== "granted") return null
  return location.fix.accuracyMeters > UNUSABLE_ACCURACY_METERS
    ? null
    : location.fix
}

export function isRoughFix(fix: LocationFix): boolean {
  return fix.accuracyMeters > ROUGH_ACCURACY_METERS
}

function isSame(a: CurrentPlace, b: CurrentPlace): boolean {
  if (a.status !== "found" || b.status !== "found") return a.status === b.status
  return (
    a.rough === b.rough &&
    a.place.label === b.place.label &&
    a.place.roadAddress === b.place.roadAddress &&
    a.place.coordinates.longitude === b.place.coordinates.longitude &&
    a.place.coordinates.latitude === b.place.coordinates.latitude
  )
}

export function createCurrentPlaceStore(
  location: LocationStore,
  describe: DescribePlace,
): CurrentPlaceStore {
  const listeners = new Set<() => void>()
  let state = NONE
  let stopLocation: (() => void) | null = null
  /** 마지막으로 주소를 조회한 자리 */
  let lookedAt: Coordinates | null = null
  /** 그 자리의 주소. 아직 찾는 중이거나 못 찾았으면 null */
  let name: PlaceName | null = null
  /** 조회를 새로 시작할 때마다 바뀐다. 늦게 온 옛 조회의 답을 가려낸다. */
  let lookupRound = 0

  function show(next: CurrentPlace) {
    if (isSame(state, next)) return
    state = next
    for (const listener of [...listeners]) listener()
  }

  function forget() {
    lookupRound += 1
    lookedAt = null
    name = null
  }

  function onLocation() {
    const fix = usableFix(location.getSnapshot())
    if (!fix) {
      forget()
      show(NONE)
      return
    }

    const at = lookedAt
    if (at && distanceMeters(at, fix.coordinates) <= RELOOKUP_DISTANCE_METERS) {
      // 제자리다. 주소는 그대로 두고 정확도 안내만 지금 값으로 맞춘다.
      if (name)
        show({
          status: "found",
          place: { ...name, coordinates: at },
          rough: isRoughFix(fix),
        })
      return
    }

    forget()
    const round = lookupRound
    const here = fix.coordinates
    lookedAt = here
    show(LOOKING)

    describe(here)
      .catch(() => null)
      .then((found) => {
        if (round !== lookupRound) return

        const latest = usableFix(location.getSnapshot())
        name = found
        show(
          found && latest
            ? {
                status: "found",
                place: { ...found, coordinates: here },
                rough: isRoughFix(latest),
              }
            : NONE,
        )
      })
  }

  return {
    subscribe(onChange) {
      const listener = () => onChange()
      listeners.add(listener)
      if (listeners.size === 1) {
        stopLocation = location.subscribe(onLocation)
        onLocation()
      }

      return () => {
        if (!listeners.delete(listener)) return
        if (listeners.size > 0) return

        stopLocation?.()
        stopLocation = null
        forget()
        state = NONE
      }
    },
    getSnapshot: () => state,
    getServerSnapshot: () => NONE,
  }
}
