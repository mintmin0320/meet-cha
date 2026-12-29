/**
 * 앱이 여는 웹 주소. 빌드할 때 정해진다 — 값이 없으면 이 머신에서 띄운 웹을 연다.
 * 화면은 전부 이 주소에서 온다. 앱에는 화면 코드가 없다.
 */
export const WEB_URL =
  process.env.EXPO_PUBLIC_WEB_URL ?? "http://localhost:3000"

/** 웹뷰가 어딘가로 가려 한다. */
export type AddressRequest = {
  url: string
  /** 화면 전체가 옮겨 가는가. 화면 안의 작은 틀(주소 검색 창, 지도 조각)이면 false */
  isTopFrame: boolean
}

/** 주소의 출처(`https://meet-cha.example`). 주소로 읽히지 않으면 null. */
function originOf(url: string): string | null {
  const found = /^(https?:\/\/[^/?#]+)/i.exec(url)
  return found ? found[1].toLowerCase() : null
}

/**
 * 그 주소를 어디서 열까 — 웹뷰 안(`here`)인가, 기기의 브라우저나 다른 앱(`outside`)인가.
 *   · 우리 웹의 주소는 웹뷰 안에서 연다
 *   · 화면 안의 작은 틀이 부르는 것은 막지 않는다 — 주소 검색 창과 지도가 다른 출처에서 온다
 *   · 그 밖에 화면 전체가 옮겨 가는 것(남의 사이트, 전화·메일·다른 앱의 링크)은 밖으로 넘긴다.
 *     앱에는 주소창도 닫기 단추도 없어서, 안에서 열면 돌아올 길이 없다
 */
export function whereToOpen(
  request: AddressRequest,
  webUrl: string,
): "here" | "outside" {
  if (!request.isTopFrame) return "here"
  if (request.url === "about:blank") return "here"

  const origin = originOf(request.url)
  return origin !== null && origin === originOf(webUrl) ? "here" : "outside"
}
