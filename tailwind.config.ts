import type { Config } from "tailwindcss"

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/features/**/*.{ts,tsx}",
    "./src/shared/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-body)"],
        title: ["var(--font-title)"],
      },
      // 글자색과 바탕색의 파랑이 서로 다르다 — 글자는 더 짙어야 흰 바탕에서 읽힌다.
      textColor: {
        blue01: "#3d66f8",
        mint01: "#54D8C7",
        ink: "#202020",
        muted: "#A8A8A8",
      },
      backgroundColor: {
        blue01: "#6687FC",
        mint01: "#54D8C7",
      },
      letterSpacing: {
        tighter048: "-0.48px",
      },
      lineHeight: {
        xl: "160%",
        l: "140%",
      },
      screens: {
        mo: { max: "767px" },
      },
      keyframes: {
        slideUp: {
          "0%": { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0)" },
        },
        // 지금 위치를 알리는 고리. 점 둘레에서 퍼져 나가며 옅어진다.
        mapRipple: {
          "0%": { transform: "scale(1)", opacity: "0.45" },
          "70%, 100%": { transform: "scale(2.6)", opacity: "0" },
        },
        pulseGrow: {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.2)" },
        },
      },
      animation: {
        "slide-up": "slideUp 0.3s ease-out",
        "map-ripple": "mapRipple 1.8s ease-out infinite",
        "pulse-grow": "pulseGrow 2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
}

export default config
