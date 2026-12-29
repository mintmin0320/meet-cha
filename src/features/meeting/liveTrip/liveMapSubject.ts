/**
 * 가는 중의 지도가 지금 무엇을 비추는가 — 움직이는 사람(가는 사람의 점)이거나 만날 곳이다.
 * 시작 화면의 지도처럼 둘을 한꺼번에 넓게 보여 주지 않고, 하나를 가까이에서 보여 준다.
 */
export type LiveMapSubject = "traveler" | "spot"

/**
 * 가는 사람의 점이 지도에 없을 때 어떻게 하나.
 *   · `wait` — 가는 사람 자신의 화면. 기기의 위치는 잠깐 놓쳤다 다시 잡히기도 한다. 지도는 보던 곳에서 기다린다
 *   · `showSpot` — 받는 사람의 화면. 점이 없는 것은 서버가 가린 것이다(출발한 자리 근처). 그동안은 만날 곳을 비춘다
 */
export type WhenTravelerMissing = "wait" | "showSpot"

/** 보여 달라고 한 것을 보여 준다. 그것이 지도에 없을 때만 다른 쪽으로 넘어간다. */
export function shownLiveSubject(
  asked: LiveMapSubject,
  onMap: { traveler: boolean; spot: boolean },
  whenTravelerMissing: WhenTravelerMissing,
): LiveMapSubject {
  if (asked === "spot") return onMap.spot ? "spot" : "traveler"
  if (onMap.traveler || !onMap.spot) return "traveler"
  return whenTravelerMissing === "showSpot" ? "spot" : "traveler"
}
