import type { CAPSULES } from "./capsules"

/** 캡슐 하나. `CAPSULES` 의 좌표(1024 칸)를 쓰는 svg 안에 둔다. */
export function CapsuleShape({
  x,
  y,
  r,
  tilt,
  top,
  bottom,
}: (typeof CAPSULES)[number]) {
  const shine = { x: x - r * 0.4, y: y - r * 0.57 }

  return (
    <g transform={`rotate(${tilt} ${x} ${y})`}>
      <circle cx={x} cy={y} r={r} fill={top} />
      <path
        d={`M${x - r} ${y} A${r} ${r} 0 0 0 ${x + r} ${y} Z`}
        fill={bottom}
      />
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
