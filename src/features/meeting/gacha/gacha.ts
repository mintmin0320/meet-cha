/**
 * 뽑기(gacha) — 더 멀리 가는 쪽이 조건을 걸고, 덜 가는 쪽이 뽑는다.
 *
 * 뽑기는 **제안 하나에 붙는다.** 만날 곳을 확정하는 개념이 없어서, "이 장소로 한다면"의
 * 판정이 나온 제안마다 뽑기를 열 수 있다.
 */

export type CapsuleColor = "mint" | "orange" | "yellow"

export const CAPSULE_COLORS: readonly CapsuleColor[] = [
  "mint",
  "orange",
  "yellow",
]

/** 캡슐에 적는 한 줄이라 짧게 받는다. */
export const PRIZE_MAX_LENGTH = 30

export type GachaDraw = {
  capsule: CapsuleColor
  /** 그 캡슐에서 나온 것. 뽑힌 순간의 글자를 그대로 박아 둔다. */
  prize: string
  drawnById: string
  drawnAt: string
}

export type Gacha = {
  /** 조건을 건 사람 — 이 제안에서 더 멀리 가는 쪽. */
  prizeById: string
  /** 건 조건. 민트 캡슐에 들어간다. */
  prize: string
  draw: GachaDraw | null
}

/**
 * 나머지 두 캡슐에 기본으로 들어 있는 것.
 * 조건을 적는 화면이 그대로 보여 준다. **캡슐 그림에도 같은 글자가 박혀 있다** (`public/gacha/capsule-{orange,yellow}.svg`) —
 * 여기를 바꾸면 그림과 결과가 서로 다른 말을 하게 되니 그림도 같이 바꿔야 한다.
 */
export const housePrize: Record<Exclude<CapsuleColor, "mint">, string> = {
  orange: "영화 티켓 반띵",
  yellow: "카페 음료 사주기",
}

export function prizeInCapsule(gacha: Gacha, capsule: CapsuleColor): string {
  return capsule === "mint" ? gacha.prize : housePrize[capsule]
}

/** 0 이상 1 미만의 수 하나로 캡슐을 고른다. 난수는 부르는 쪽(서버)이 만든다. */
export function pickCapsule(random: number): CapsuleColor {
  const index = Math.min(
    CAPSULE_COLORS.length - 1,
    Math.floor(random * CAPSULE_COLORS.length),
  )
  return CAPSULE_COLORS[Math.max(0, index)]
}

export type PrizeCheck =
  { ok: true; prize: string } | { ok: false; reason: "empty" | "tooLong" }

export function checkPrize(value: unknown): PrizeCheck {
  if (typeof value !== "string") return { ok: false, reason: "empty" }

  const prize = value.trim()
  if (prize.length === 0) return { ok: false, reason: "empty" }
  if (prize.length > PRIZE_MAX_LENGTH) return { ok: false, reason: "tooLong" }

  return { ok: true, prize }
}

/** 지금 이 뽑기가 어디까지 왔나. 화면과 서버 액션이 같은 판정을 쓴다. */
export type GachaStage = "needsPrize" | "readyToDraw" | "drawn"

export function gachaStage(gacha: Gacha | null): GachaStage {
  if (!gacha) return "needsPrize"
  return gacha.draw ? "drawn" : "readyToDraw"
}
