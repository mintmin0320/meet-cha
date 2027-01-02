type SpinnerProps = {
  size: number
  className?: string
}

/**
 * 기다리는 중 표시. 글자색을 따라간다.
 * 그림 파일로 두지 않는다 — 누른 뒤에야 내려받기 시작해서, 느린 통신에서는 빈 버튼만 보인다.
 */
export function Spinner({ size, className }: SpinnerProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      aria-hidden
      data-waiting
      className={className}
    >
      <circle cx="20" cy="20" r="14" strokeOpacity="0.3" />
      <path d="M20 6 A14 14 0 0 1 34 20" strokeLinecap="round">
        <animateTransform
          attributeName="transform"
          type="rotate"
          from="0 20 20"
          to="360 20 20"
          dur="0.8s"
          repeatCount="indefinite"
        />
      </path>
    </svg>
  )
}
