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

/** 제목용. CSS 변수 `--font-title` 로 노출된다. */
export const titleFont = localFont({
  variable: "--font-title",
  display: "swap",
  src: [{ path: "./rundr-Bold.woff", weight: "700", style: "normal" }],
})
