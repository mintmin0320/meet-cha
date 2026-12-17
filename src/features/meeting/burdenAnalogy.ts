/**
 * 이동 부담을 숫자 대신 **익숙한 것에 빗대어** 말한다.
 * 「2시간」보다 「영화 한 편 볼 시간」이 얼마나 먼지 더 잘 와닿는다.
 * 돌려주는 말은 "…시간이에요" / "…값이에요" 앞에 붙는 꾸밈말이다.
 */

export function timeAnalogy(durationMinutes: number): string {
  const hours = Math.floor(durationMinutes / 60)

  if (hours >= 10) return `${hours}시간이면 거의 비행기로 미국을 갈 수 있는`
  if (hours >= 5) return `${hours}시간이면 하루 일하는 시간에 가까운`
  if (hours >= 2) return `${hours}시간이면 어벤져스 엔드게임 한 편 볼 수 있는`
  if (hours >= 1) return `${hours}시간이면 축구 한 경기를 볼 수 있는`
  if (durationMinutes > 0)
    return `${durationMinutes}분이면 간단한 유튜브 동영상을 볼 수 있는`
  return "0분이면 컵라면 + 삼각김밥 먹을 수 있는"
}

export function fareAnalogy(fareWon: number): string {
  const amount = `${fareWon.toLocaleString("ko-KR")}원이면`

  if (fareWon >= 30000) return `${amount} 탕후루 30개`
  if (fareWon >= 23000) return `${amount} 황금올리브치킨 한 마리`
  if (fareWon >= 15000) return `${amount} 영화관 티켓 + 팝콘 + 콜라`
  if (fareWon >= 10000) return `${amount} 넷플릭스 결제 비용`
  if (fareWon > 6000) return `${amount} 든든한 국밥 한 그릇`
  if (fareWon > 3000) return `${amount} 카페 음료 한 잔`
  if (fareWon > 1000) return `${amount} 간단한 간식`
  if (fareWon > 0) return `${amount} 불량식품도 못 사는`
  return "0원이면 그냥 서로 더치페이 해도 될"
}
