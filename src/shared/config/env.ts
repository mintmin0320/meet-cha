/**
 * 공유 링크·리다이렉트가 기준으로 삼는 앱 주소.
 *
 * 옛 프로젝트는 공유 URL 에 `http://localhost:3000` 을 하드코딩해 두어
 * 배포하면 링크가 그대로 깨지는 상태였다. 그 재발을 막으려고 처음부터 환경변수로 뺀다.
 */
export const BASE_URL =
  process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"

/**
 * 카카오 지도를 불러오는 JavaScript 키. 브라우저에 실리는 값이고 등록한 주소에서만 통한다.
 * 없으면 지도 자리가 비고 나머지는 그대로 돈다.
 */
export const KAKAO_MAP_KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY
