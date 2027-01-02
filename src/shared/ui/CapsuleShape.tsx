import type { CAPSULES } from "./capsules"

type CapsuleShapeProps = (typeof CAPSULES)[number] & {
  /** 위아래 반쪽이 맞물리는 띠의 색. 크게 그릴 때만 준다 */
  seam?: string
}

/** 캡슐 하나. `CAPSULES` 의 좌표(1024 칸)를 쓰는 svg 안에 둔다. */
export function CapsuleShape({
  x,
  y,
  r,
  tilt,
  top,
  bottom,
  seam,
}: CapsuleShapeProps) {
  // 띠 아래쪽 끝의 반너비 — 띠가 캡슐 밖으로 나가지 않게 한다.
  const band = r * 0.1
  const half = Math.sqrt(r * r - band * band)
  const shine = { x: x - r * 0.4, y: y - r * 0.57 }

  return (
    <g transform={`rotate(${tilt} ${x} ${y})`}>
      <circle cx={x} cy={y} r={r} fill={top} />
      <path
        d={`M${x - r} ${y} A${r} ${r} 0 0 0 ${x + r} ${y} Z`}
        fill={seam ?? bottom}
      />
      {seam && (
        <path
          d={`M${x - half} ${y + band} A${r} ${r} 0 0 0 ${x + half} ${y + band} Z`}
          fill={bottom}
        />
      )}
      <ellipse
        cx={shine.x}
        cy={shine.y}
        rx={r * 0.21}
        ry={r * 0.095}
        fill="#fff"
        transform={`rotate(-32 ${shine.x} ${shine.y})`}
      />
    </g>
  )
}
