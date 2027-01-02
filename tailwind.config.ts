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
      },
      // 값과 쓰는 곳은 docs/design.md 가 정한다. 01 은 짙은 것, 02 는 옅은 바탕.
      colors: {
        blue01: "#2F4BE0",
        blue02: "#E6EBFF",
        mint02: "#DFF4F2",
        orange02: "#FDE6E1",
        yellow02: "#FDF2D5",
        ink: "#161B33",
        muted: "#525B7A",
        capsule: "#2A2140",
        ground: "#F3F5FA",
        line: "#DDE2EE",
      },
      // 캡슐 색은 글자와 바탕이 다르다 — 글자는 훨씬 짙어야 읽힌다.
      textColor: {
        mint01: "#0F6B5F",
        orange01: "#A63A1C",
        yellow01: "#7A5600",
      },
      backgroundColor: {
        mint01: "#6FD8C8",
        yellow01: "#FFD45C",
      },
      // 글자 크기는 14 · 16 · 18 · 26 넷을 쓴다.
      fontSize: {
        "2xl": ["26px", "1.35"],
      },
      // 모서리는 작은 것 12 · 버튼과 칸 14 · 카드 20.
      borderRadius: {
        md: "12px",
        lg: "14px",
        "2xl": "20px",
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
        // 첫 화면의 캡슐이 위에서 떨어져 한 번 튄다.
        capsuleDrop: {
          "0%": { transform: "translateY(-3600px)" },
          "60%": { transform: "translateY(0)" },
          "78%": { transform: "translateY(-70px)" },
          "100%": { transform: "translateY(0)" },
        },
        riseIn: {
          "0%": { transform: "translateY(12px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
      animation: {
        "slide-up": "slideUp 0.3s ease-out",
        "map-ripple": "mapRipple 1.8s ease-out infinite",
        "pulse-grow": "pulseGrow 2s ease-in-out infinite",
        "capsule-drop": "capsuleDrop 0.6s ease-in both",
        "rise-in": "riseIn 0.35s ease-out both",
      },
    },
  },
  plugins: [],
}

export default config
