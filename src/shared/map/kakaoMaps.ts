import type { MapScript } from "./mapLoader"

/** 카카오 지도 스크립트가 `window.kakao.maps` 에 올려 두는 것 가운데 우리가 쓰는 만큼. */
export type KakaoMaps = {
  /** 지도 본체를 마저 불러오고, 끝나면 알린다 */
  load(onReady: () => void): void
  LatLng: new (latitude: number, longitude: number) => KakaoLatLng
  LatLngBounds: new () => KakaoLatLngBounds
  Map: new (
    container: HTMLElement,
    options: { center: KakaoLatLng; level: number },
  ) => KakaoMap
  /** 지도 위에 우리 요소를 그대로 올린다 */
  CustomOverlay: new (options: {
    position: KakaoLatLng
    content: HTMLElement
    /** 요소의 어디가 그 자리에 닿는가. 0 이 위, 1 이 아래 */
    yAnchor?: number
  }) => KakaoOverlay
}

export type KakaoLatLng = object
export type KakaoLatLngBounds = { extend(point: KakaoLatLng): void }
export type KakaoMap = {
  setCenter(point: KakaoLatLng): void
  /** 숫자가 클수록 넓게 보인다 */
  setLevel(level: number): void
  /** 범위가 다 들어오게 맞춘다. 여백은 위·오른쪽·아래·왼쪽(px) */
  setBounds(
    bounds: KakaoLatLngBounds,
    top?: number,
    right?: number,
    bottom?: number,
    left?: number,
  ): void
}
export type KakaoOverlay = {
  setPosition(point: KakaoLatLng): void
  setMap(map: KakaoMap | null): void
}

declare global {
  interface Window {
    kakao?: { maps?: KakaoMaps }
  }
}

/**
 * 카카오 지도 스크립트를 페이지에 꽂는 방법.
 * 키가 없거나, 스크립트가 안 오거나(등록 안 된 주소·차단·네트워크), 와도 지도가 없으면 실패다.
 * `document` 를 받아서 쓰는 건 브라우저 없이도 규칙을 시험하려는 것이다.
 */
export function createKakaoMapScript(
  page: Pick<Document, "createElement" | "head"> | undefined,
  key: string | undefined,
  readMaps: () => KakaoMaps | undefined,
): MapScript {
  return (onDone) => {
    if (!page || !key) {
      onDone(false)
      return
    }

    const script = page.createElement("script")
    // 본체는 `load` 를 부를 때 받는다. 그래야 다 받았는지를 알 수 있다.
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false`
    script.async = true
    script.onerror = () => onDone(false)
    script.onload = () => {
      const maps = readMaps()
      if (!maps) {
        onDone(false)
        return
      }
      maps.load(() => onDone(true))
    }
    page.head.appendChild(script)
  }
}
