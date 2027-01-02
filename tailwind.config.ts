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
        display: ["var(--font-display)", "var(--font-body)"],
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
        // 영수증 화면 — 종이가 나오는 틈, 파랑 위의 둘째 버튼, 파랑 위의 흐린 글, 종이의 점선
        deep: "#1E33AE",
        lift: "#5068E6",
        mist: "#DCE3FF",
        crease: "#C9D0E4",
        // 도착 도장. 다른 데 쓰지 않는다
        stamp: "#C93A27",
        // 캡슐 화면의 바탕 — 뽑는 중, 조건 적기
        sky: "#95ACFF",
        mint03: "#B4EAE1",
      },
      // 캡슐 색은 글자와 바탕이 다르다 — 글자는 훨씬 짙어야 읽힌다.
      textColor: {
        mint01: "#0F6B5F",
        orange01: "#A63A1C",
        yellow01: "#7A5600",
        // 파랑 바탕 위의 노란 글
        glow: "#FFD45C",
      },
      backgroundColor: {
        mint01: "#6FD8C8",
        yellow01: "#FFD45C",
      },
      // 글자 크기는 14 · 16 · 18 · 26 넷을 쓴다. 따로 쓰는 것은 남은 거리 84(단위 38), 캡슐 화면의 제목 40 과 적는 칸 22.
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
        // 영수증이 틈에서 밀려 나온다.
        receiptOut: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(0)" },
        },
        // 캡슐이 굴러 들어온 뒤 제자리에서 이리저리 구른다.
        rollIn: {
          "0%": { transform: "translateX(-120vw) rotate(-400deg)" },
          "100%": { transform: "translateX(0) rotate(0)" },
        },
        rollSway: {
          "0%": { transform: "translateX(-10px) rotate(-16deg)" },
          "100%": { transform: "translateX(10px) rotate(16deg)" },
        },
        // 뚜껑이 들리고 종이가 올라온다. 멈춘 모습은 각 요소의 마지막 값과 같다.
        lidOpen: {
          "0%": { transform: "translateY(90px) rotate(0)" },
          "100%": { transform: "translateY(0) rotate(-10deg)" },
        },
        paperOut: {
          "0%": { transform: "translateY(60px) scale(0.5)", opacity: "0" },
          "100%": { transform: "rotate(-3deg)", opacity: "1" },
        },
        // 도장이 한 번 찍힌다.
        stampDown: {
          "0%": { transform: "scale(1.8)", opacity: "0" },
          "60%": { transform: "scale(0.94)", opacity: "1" },
          "100%": { transform: "scale(1)" },
        },
        // 캡슐이 언덕을 조금 오르다 미끄러진다.
        climb: {
          "0%": { transform: "translate(-12px, 8px) rotate(-30deg)" },
          "100%": { transform: "translate(12px, -8px) rotate(30deg)" },
        },
        letterBounce: {
          "0%": { transform: "translateY(24px) scale(0.6)", opacity: "0" },
          "45%": { transform: "translateY(-14px) scale(1.12)", opacity: "1" },
          "70%": { transform: "translateY(4px) scale(0.96)" },
          "100%": { transform: "translateY(0) scale(1)" },
        },
        // 가운데로 모여 있다가(--from) 제자리로 벌어진다.
        splitApart: {
          "0%": { transform: "translateX(var(--from))" },
          "100%": { transform: "translateX(0)" },
        },
        popIn: {
          "0%": { transform: "scale(0)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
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
        "receipt-out": "receiptOut 0.7s ease-out both",
        "roll-in": "rollIn 0.9s ease-out both",
        "roll-sway": "rollSway 0.7s ease-in-out infinite alternate",
        "lid-open": "lidOpen 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 0.25s both",
        "paper-out":
          "paperOut 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) 0.4s both",
        stamp: "stampDown 0.35s ease-in 0.4s both",
        climb: "climb 1.6s ease-in-out infinite alternate",
        "letter-bounce": "letterBounce 0.5s ease-out both",
        "split-apart":
          "splitApart 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) 1.3s both",
        "pop-in": "popIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) 1.4s both",
        "rise-in": "riseIn 0.35s ease-out both",
      },
    },
  },
  plugins: [],
}

export default config
