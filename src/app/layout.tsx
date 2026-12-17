import type { Metadata } from "next"

import { bodyFont, titleFont } from "@/shared/assets/fonts"
import "@/shared/styles/globals.css"
import { Toasts } from "@/shared/ui/Toasts"

// TODO: 제품 카피가 정해지면 교체한다 (임시값)
export const metadata: Metadata = {
  title: "meet-cha",
  description: "약속 장소를 정하는 서비스",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${bodyFont.variable} ${titleFont.variable}`}>
      <body className="mx-auto h-full max-w-[767px] bg-white font-sans">
        {children}
        <Toasts />
      </body>
    </html>
  )
}
