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
