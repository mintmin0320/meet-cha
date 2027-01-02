/**
 * 뒤집힌 빈 캡슐. 줄 것이 없는 안내 화면에 둔다.
 * 그림 파일로 두지 않는다 — 통신이 안 될 때 뜨는 화면에도 보여야 한다.
 */
export function EmptyCapsule() {
  return (
    <svg
      width="180"
      height="180"
      viewBox="0 10 200 200"
      fill="none"
      aria-hidden
    >
      <g transform="rotate(150 100 110)">
        <path d="M4 110 A96 96 0 1 1 196 110 Z" fill="#E1E7FF" />
        <path d="M4 110 A96 96 0 0 0 196 110 Z" fill="#7F98FF" />
        <rect x="4" y="110" width="192" height="10" fill="#6B86F5" />
        <ellipse
          cx="60"
          cy="46"
          rx="19"
          ry="9"
          fill="#fff"
          transform="rotate(-32 60 46)"
        />
      </g>
    </svg>
  )
}
