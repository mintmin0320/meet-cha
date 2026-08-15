/**
 * 공유 링크·리다이렉트가 기준으로 삼는 앱 주소.
 *
 * 옛 프로젝트는 공유 URL 에 `http://localhost:3000` 을 하드코딩해 두어
 * 배포하면 링크가 그대로 깨지는 상태였다. 그 재발을 막으려고 처음부터 환경변수로 뺀다.
 */
export const BASE_URL =
  process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"
