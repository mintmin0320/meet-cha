import type { Coordinates } from "./coordinates"
import {
  FAKE_LOCATION_KEY,
  readFakeLocation,
  writeFakeLocation,
} from "./fakeLocation"

/**
 * 이 브라우저의 가짜 위치를 읽고, 정하고, 바뀌는 것을 듣는다.
 * 다른 탭에서 바꾼 것은 브라우저가 알려 주고(storage), 같은 탭에서 바꾼 것은 여기서 직접 알린다.
 */

const listeners = new Set<() => void>()

function storage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

export function currentFakeLocation(): Coordinates | null {
  return readFakeLocation(storage())
}

export function subscribeFakeLocation(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === FAKE_LOCATION_KEY) onChange()
  }
  listeners.add(onChange)
  window.addEventListener("storage", onStorage)

  return () => {
    listeners.delete(onChange)
    window.removeEventListener("storage", onStorage)
  }
}

/** 가짜 위치를 정한다. null 이면 끈다. */
export function setFakeLocation(coordinates: Coordinates | null): void {
  const target = storage()
  if (!target) return

  writeFakeLocation(target, coordinates)
  for (const listener of [...listeners]) listener()
}
