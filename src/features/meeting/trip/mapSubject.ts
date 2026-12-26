/**
 * 시작 화면의 지도가 지금 무엇을 확인시켜 주는가.
 * 지도는 내 위치와 만날 곳을 한꺼번에 보여 주지 않는다 — 하나를 가까이에서 보여 줘야 맞는지 알아볼 수 있다.
 */
export type MapSubject = "me" | "spot"

/**
 * 보여 달라고 한 것을 보여 준다. 만날 곳을 보여 달라고 했는데 그 좌표를 모르면 내 위치로 돌아간다.
 *
 * 내 위치를 모를 때 만날 곳으로 넘어가지는 않는다 — 위치는 잠깐 놓쳤다 다시 잡히기도 하는데,
 * 그때마다 지도가 만날 곳으로 갔다 돌아오면 보던 곳을 빼앗는다.
 */
export function shownSubject(asked: MapSubject, hasSpot: boolean): MapSubject {
  return asked === "spot" && !hasSpot ? "me" : asked
}
