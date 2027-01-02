import { IBM_Plex_Sans_KR } from "next/font/google"

/**
 * 모든 글자에 쓴다. CSS 변수 `--font-body` 로 노출된다.
 * IBM Plex Sans KR (SIL OFL 1.1) — 파일을 저장소에 두지 않고 빌드 때 받아 온다.
 * 한글은 글자 묶음별로 나뉘어 있어 화면에 나온 글자만 내려받는다. 그래서 미리 받기를 끈다.
 */
export const bodyFont = IBM_Plex_Sans_KR({
  variable: "--font-body",
  display: "swap",
  weight: ["400", "500", "600", "700"],
  preload: false,
})
