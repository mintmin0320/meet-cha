import { readCoordinates, type Coordinates } from "./coordinates"
import type { LocationSource } from "./locationStore"

/**
 * 가짜 위치 — 로컬에서 걷지 않고 「움직이는 사람」을 보려는 것이다. 리모컨이 정한다.
 *
 * **`NEXT_PUBLIC_FAKE_LOCATION=1` 로 빌드했을 때만 본다.** 배포 환경에는 이 값을 넣지 않는다 —
 * 그러면 위치의 출처는 브라우저 그대로이고, 아래 자리에 무엇이 적혀 있어도 읽지 않는다.
 */

/** 이 브라우저의 가짜 위치를 두는 자리. 탭끼리 같이 본다. */
export const FAKE_LOCATION_KEY = "meetcha:fake-location"

/** 가짜 위치에 붙이는 오차. 도착으로 칠 만큼 정확한 값이어야 가는 중을 끝까지 볼 수 있다. */
const FAKE_ACCURACY_METERS = 10

export function isFakeLocationBuilt(): boolean {
  return process.env.NEXT_PUBLIC_FAKE_LOCATION === "1"
}

export function readFakeLocation(
  storage: Pick<Storage, "getItem"> | undefined,
): Coordinates | null {
  try {
    const saved = storage?.getItem(FAKE_LOCATION_KEY)
    return saved ? readCoordinates(JSON.parse(saved)) : null
  } catch {
    // 저장소를 못 읽거나 값이 깨졌으면 가짜 위치가 없는 것이다.
    return null
  }
}

/** 가짜 위치를 정한다. null 이면 끈다 — 진짜 위치로 돌아간다. */
export function writeFakeLocation(
  storage: Pick<Storage, "setItem" | "removeItem">,
  coordinates: Coordinates | null,
): void {
  if (coordinates)
    storage.setItem(FAKE_LOCATION_KEY, JSON.stringify(coordinates))
  else storage.removeItem(FAKE_LOCATION_KEY)
}

export type NudgeDirection = "north" | "south" | "east" | "west"

const METERS_PER_LATITUDE_DEGREE = 111_195

/** 한 방향으로 몇 m 옮긴 자리. 동네 안에서 쓰는 어림이다. */
export function nudge(
  from: Coordinates,
  direction: NudgeDirection,
  meters: number,
): Coordinates {
  const sign = direction === "north" || direction === "east" ? 1 : -1

  if (direction === "north" || direction === "south") {
    return {
      longitude: from.longitude,
      latitude: from.latitude + (sign * meters) / METERS_PER_LATITUDE_DEGREE,
    }
  }

  // 경도 한 칸의 길이는 위도가 높을수록 짧다.
  const metersPerLongitudeDegree =
    METERS_PER_LATITUDE_DEGREE * Math.cos((from.latitude * Math.PI) / 180)
  return {
    longitude: from.longitude + (sign * meters) / metersPerLongitudeDegree,
    latitude: from.latitude,
  }
}

type FakeLocationPort = {
  /** 진짜 위치의 출처 */
  real: LocationSource
  readFake(): Coordinates | null
  /** 가짜 위치가 바뀌거나 꺼질 때 부른다. 그만 듣는 함수를 돌려준다. */
  onFakeChange(listener: () => void): () => void
}

/**
 * 가짜 위치가 정해져 있으면 그 자리를, 아니면 진짜 위치를 주는 출처.
 * 추적 중에 가짜 위치가 바뀌면 그 자리에서 갈아탄다 — 화면을 다시 열지 않아도 된다.
 * 가짜 위치를 쓰는 동안에는 진짜 추적을 열지 않는다(권한도 묻지 않는다).
 */
export function createSwitchableLocationSource({
  real,
  readFake,
  onFakeChange,
}: FakeLocationPort): LocationSource {
  return {
    watch(onReading) {
      function open(): () => void {
        const fake = readFake()
        if (!fake) return real.watch(onReading)

        onReading({
          kind: "fix",
          fix: { coordinates: fake, accuracyMeters: FAKE_ACCURACY_METERS },
        })
        return () => {}
      }

      let stop = open()
      const stopListening = onFakeChange(() => {
        stop()
        stop = open()
      })

      return () => {
        stopListening()
        stop()
      }
    },
  }
}

/** 위치의 출처를 고른다. 가짜 위치를 쓰게 빌드하지 않았으면 진짜 출처를 **그대로** 돌려준다. */
export function pickLocationSource({
  fakeBuilt,
  ...port
}: FakeLocationPort & { fakeBuilt: boolean }): LocationSource {
  return fakeBuilt ? createSwitchableLocationSource(port) : port.real
}
