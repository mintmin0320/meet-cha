import type { Metadata } from "next"

import { bodyFont, displayFont } from "@/shared/assets/fonts"
import { BASE_URL } from "@/shared/config/env"
import "@/shared/styles/globals.css"
import { Toasts } from "@/shared/ui/Toasts"

export const metadata: Metadata = {
  // 미리보기 그림의 주소가 이 주소로 시작한다.
  metadataBase: new URL(BASE_URL),
  title: "밋챠",
  description: "멀리 오는 친구에게 뽑기로 갚아요",
  openGraph: { siteName: "밋챠", locale: "ko_KR", type: "website" },
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${bodyFont.variable} ${displayFont.variable}`}>
      <body className="mx-auto h-full max-w-[767px] bg-white font-sans text-ink">
        {children}
        <Toasts />
      </body>
    </html>
  )
}
