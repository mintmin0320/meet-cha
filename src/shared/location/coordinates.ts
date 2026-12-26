/** 지도 위의 한 점. 경도·위도의 순서를 헷갈리지 않게 이름으로 든다. */
export type Coordinates = {
  longitude: number
  latitude: number
}

/** 좌표로 읽을 수 있는 값인지 본다. 숫자가 아니거나 지구 밖이면 좌표가 아니다. */
export function readCoordinates(value: unknown): Coordinates | null {
  if (typeof value !== "object" || value === null) return null
  if (!("longitude" in value) || !("latitude" in value)) return null

  const { longitude, latitude } = value
  if (typeof longitude !== "number" || typeof latitude !== "number") return null
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null
  if (Math.abs(longitude) > 180 || Math.abs(latitude) > 90) return null

  return { longitude, latitude }
}

const EARTH_RADIUS_METERS = 6_371_000

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

/** 두 점 사이의 직선 거리(m). 지구를 공으로 보고 잰다 — 동네 안에서는 오차가 1m 안쪽이다. */
export function distanceMeters(a: Coordinates, b: Coordinates): number {
  const latitudeGap = toRadians(b.latitude - a.latitude)
  const longitudeGap = toRadians(b.longitude - a.longitude)
  const h =
    Math.sin(latitudeGap / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) *
      Math.cos(toRadians(b.latitude)) *
      Math.sin(longitudeGap / 2) ** 2

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(h))
}
