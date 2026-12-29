import { describe, expect, it } from "vitest"

import { whereToOpen } from "./webAddress"

const WEB = "https://meet-cha.example"
const whole = (url: string) => ({ url, isTopFrame: true })

describe("웹뷰가 가려는 주소를 어디서 열까", () => {
  it("우리 웹의 주소는 웹뷰 안에서 연다", () => {
    expect(whereToOpen(whole(`${WEB}/m/abc/share`), WEB)).toBe("here")
    expect(whereToOpen(whole(`${WEB}?from=app`), WEB)).toBe("here")
    expect(whereToOpen(whole("HTTPS://MEET-CHA.example/"), WEB)).toBe("here")
  })

  it("남의 사이트로 화면 전체가 옮겨 가면 기기의 브라우저로 넘긴다 — 앱 안에는 돌아올 길이 없다", () => {
    expect(whereToOpen(whole("https://map.kakao.com/link/1"), WEB)).toBe(
      "outside",
    )
  })

  it("우리 주소로 시작하기만 하는 남의 주소에 속지 않는다", () => {
    expect(whereToOpen(whole(`${WEB}.evil.example/`), WEB)).toBe("outside")
    expect(whereToOpen(whole(`https://evil.example/?next=${WEB}`), WEB)).toBe(
      "outside",
    )
  })

  it("주소가 같아도 http 와 https 는 다른 곳이다", () => {
    expect(whereToOpen(whole("http://meet-cha.example/"), WEB)).toBe("outside")
  })

  it("전화·메일·다른 앱을 여는 링크는 밖으로 넘긴다", () => {
    expect(whereToOpen(whole("tel:0212345678"), WEB)).toBe("outside")
    expect(whereToOpen(whole("kakaolink://send"), WEB)).toBe("outside")
  })

  it("화면 안의 작은 틀이 다른 출처를 부르는 것은 막지 않는다 — 주소 검색 창과 지도가 그렇게 온다", () => {
    expect(
      whereToOpen(
        { url: "https://postcode.map.daum.net/search", isTopFrame: false },
        WEB,
      ),
    ).toBe("here")
  })

  it("빈 화면으로 가는 것은 막지 않는다", () => {
    expect(whereToOpen(whole("about:blank"), WEB)).toBe("here")
  })

  it("개발할 때는 이 머신의 주소가 우리 웹이다", () => {
    const local = "http://localhost:3000"

    expect(whereToOpen(whole(`${local}/address-search`), local)).toBe("here")
    expect(whereToOpen(whole("http://localhost:8081/"), local)).toBe("outside")
  })
})
