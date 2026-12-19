"use client"

import { useEffect } from "react"

type GlobalErrorProps = {
  error: Error & { digest?: string }
  retry: () => void
}

/**
 * 앱의 뼈대(맨 위 레이아웃)까지 깨졌을 때의 마지막 안전망.
 * 레이아웃을 대신하므로 문서 뼈대를 스스로 그리고, 전역 스타일·폰트가 닿지 않아
 * 모양을 여기 직접 적는다. 그래서 일부러 가장 단순하게 둔다.
 */
export default function GlobalError({ error, retry }: GlobalErrorProps) {
  useEffect(() => {
    console.error("앱 뼈대를 그리지 못했다", error.digest ?? error)
  }, [error])

  return (
    <html lang="ko">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          padding: 16,
          fontFamily: "system-ui, sans-serif",
          background: "#fff",
          color: "#202020",
        }}
      >
        <title>meet-cha</title>
        <h1 style={{ margin: 0, fontSize: 24 }}>잠깐 문제가 생겼어요</h1>
        <p style={{ margin: 0, color: "#A8A8A8" }}>
          잠시 뒤에 다시 시도해 주세요.
        </p>
        <button
          onClick={() => retry()}
          style={{
            marginTop: 12,
            height: 60,
            width: "100%",
            maxWidth: 735,
            border: 0,
            borderRadius: 10,
            background: "#6687FC",
            color: "#fff",
            fontSize: 18,
            fontWeight: 700,
          }}
        >
          다시 시도
        </button>
      </body>
    </html>
  )
}
