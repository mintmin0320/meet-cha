import "server-only"

import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"
import type { ReactElement } from "react"

import { CapsuleShape } from "./CapsuleShape"
import { CAPSULES } from "./capsules"

/**
 * 링크 미리보기 그림. 메신저는 가장자리를 조금 자르기도 해서 중요한 것은 안쪽에 둔다.
 *
 * 글꼴 파일(IBM Plex Sans KR, SIL OFL 1.1)에는 **여기서 쓰는 글자만** 들어 있다.
 * 그림 속 문구를 바꾸면 그 글자를 넣어 파일을 다시 받는다 — Google Fonts 주소의 `text=` 에 글자를 적는다.
 */
export const previewSize = { width: 1200, height: 630 }

const BLUE = "#2F4BE0"
const INK = "#161B33"

async function draw(content: ReactElement): Promise<ImageResponse> {
  const fonts = join(process.cwd(), "src/shared/assets/fonts")
  const [semibold, bold] = await Promise.all([
    readFile(join(fonts, "preview-600.ttf")),
    readFile(join(fonts, "preview-700.ttf")),
  ])
  return new ImageResponse(content, {
    ...previewSize,
    fonts: [
      { name: "Plex", data: semibold, weight: 600, style: "normal" },
      { name: "Plex", data: bold, weight: 700, style: "normal" },
    ],
  })
}

function Capsules({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="90 105 850 850">
      {/* 부품으로 두면 그려지지 않는다 — 그림 도구는 svg 안의 부품을 펼치지 못한다. 불러서 펼쳐 넣는다. */}
      {CAPSULES.map((capsule) => (
        <g key={capsule.bottom}>{CapsuleShape(capsule)}</g>
      ))}
    </svg>
  )
}

const canvas = {
  width: "100%",
  height: "100%",
  display: "flex",
  background: BLUE,
  color: "#fff",
  fontFamily: "Plex",
} as const

/** 밋챠 자체를 보낼 때. */
export function drawDefaultPreview() {
  return draw(
    <div
      style={{
        ...canvas,
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Capsules size={320} />
      <div
        style={{ display: "flex", fontSize: 130, fontWeight: 700, height: 176 }}
      >
        <span>밋</span>
        <span style={{ color: "#FFD45C", margin: "0 0 0 28px" }}>+</span>
        <span style={{ color: "#FFD45C", marginLeft: 28 }}>가</span>
        <span>챠</span>
      </div>
      <div style={{ fontSize: 44, fontWeight: 600 }}>
        멀리 오는 친구에게 뽑기로 갚아요
      </div>
    </div>,
  )
}

type BurdenPreview = {
  time: string
  fareWon: number
  transferCount: number
}

/** 친구를 초대할 때. 걸리는 시간이 가장 크게 보이는 영수증이다. */
export function drawInvitePreview({
  time,
  fareWon,
  transferCount,
}: BurdenPreview) {
  const row = {
    display: "flex",
    justifyContent: "space-between",
    fontSize: 44,
    fontWeight: 600,
    marginTop: 14,
  } as const

  return draw(
    <div style={{ ...canvas, position: "relative" }}>
      <div
        style={{
          position: "absolute",
          left: 60,
          top: 56,
          width: 630,
          height: 640,
          display: "flex",
          flexDirection: "column",
          padding: "48px 48px",
          background: "#fff",
          color: INK,
          transform: "rotate(-3deg)",
        }}
      >
        <div style={{ fontSize: 38, fontWeight: 600, color: "#525B7A" }}>
          친구가 오는 데 걸리는 시간
        </div>
        <div
          style={{
            // 「12시간 59분」도 한 줄에 들어가게 한다.
            fontSize: time.length > 7 ? 102 : 118,
            fontWeight: 700,
            letterSpacing: -4,
            whiteSpace: "nowrap",
            lineHeight: 1.3,
          }}
        >
          {time}
        </div>
        <div
          style={{
            borderTop: "5px dashed #C9D0E4",
            margin: "18px 0 8px",
            display: "flex",
          }}
        />
        <div style={row}>
          <span>교통비</span>
          <span>{`${fareWon.toLocaleString("ko-KR")}원`}</span>
        </div>
        <div style={row}>
          <span>환승</span>
          <span>{`${transferCount}회`}</span>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          right: 36,
          top: 44,
          width: 400,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          fontSize: 54,
          fontWeight: 700,
          lineHeight: 1.3,
        }}
      >
        <Capsules size={350} />
        <span style={{ marginTop: 24 }}>뽑기로</span>
        <span>갚아 주세요</span>
      </div>
    </div>,
  )
}
