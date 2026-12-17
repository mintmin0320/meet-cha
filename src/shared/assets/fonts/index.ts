import { Nanum_Gothic } from "next/font/google"
import localFont from "next/font/local"

/** 본문용. CSS 변수 `--font-body` 로 노출된다. */
export const bodyFont = localFont({
  variable: "--font-body",
  display: "swap",
  src: [
    { path: "./Pretendard-Light.woff2", weight: "300", style: "normal" },
    { path: "./Pretendard-Regular.woff2", weight: "400", style: "normal" },
    { path: "./Pretendard-Bold.woff2", weight: "700", style: "normal" },
  ],
})

/**
 * 제목용. CSS 변수 `--font-title` 로 노출된다.
 * 나눔고딕 ExtraBold (SIL OFL 1.1) — 파일을 저장소에 두지 않고 빌드 때 받아 온다.
 * 굵기를 하나만 싣기 때문에 제목은 굵기 지정과 상관없이 이 굵기로 그려진다.
 */
export const titleFont = Nanum_Gothic({
  variable: "--font-title",
  display: "swap",
  weight: "800",
  preload: false,
})
