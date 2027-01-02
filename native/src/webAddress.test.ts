import { describe, expect, it } from "vitest"

import { isOurWeb, staysOnPage, whereToOpen, whereToReopen } from "./webAddress"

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

describe("다리의 메시지를 보낸 틀", () => {
  it("우리 웹이 보낸 것만 듣는다", () => {
    expect(isOurWeb(`${WEB}/m/abc/on-the-way`, WEB)).toBe(true)
  })

  it("화면 안의 다른 출처 틀(주소 검색 창, 지도)이 보낸 것은 듣지 않는다", () => {
    expect(isOurWeb("https://postcode.map.daum.net/search", WEB)).toBe(false)
    expect(isOurWeb("https://meet-cha.example.evil.test/", WEB)).toBe(false)
    expect(isOurWeb("about:blank", WEB)).toBe(false)
    expect(isOurWeb("", WEB)).toBe(false)
  })
})

describe("화면 전체가 옮겨 갈 때 지금 문서가 남는가", () => {
  it("주소의 # 뒤만 바뀌면 문서는 그대로다 — 그 화면의 위치 추적을 끊지 않는다", () => {
    expect(staysOnPage(`${WEB}/m/abc#map`, `${WEB}/m/abc`)).toBe(true)
    expect(staysOnPage(`${WEB}/m/abc`, `${WEB}/m/abc#map`)).toBe(true)
  })

  it("다른 주소로 가면 문서가 바뀐다", () => {
    expect(staysOnPage(`${WEB}/m/abc/share`, `${WEB}/m/abc`)).toBe(false)
    expect(staysOnPage(`${WEB}/m/abc?x=1`, `${WEB}/m/abc`)).toBe(false)
  })

  it("같은 주소로 다시 가면 새로 고침이다 — 문서가 새로 뜬다", () => {
    expect(staysOnPage(`${WEB}/m/abc`, `${WEB}/m/abc`)).toBe(false)
  })

  it("처음 뜰 때는 남을 문서가 없다", () => {
    expect(staysOnPage(`${WEB}/`, null)).toBe(false)
  })
})

describe("웹뷰를 새로 띄울 때 어디를 열까", () => {
  it("보던 화면으로 돌아간다", () => {
    expect(whereToReopen(`${WEB}/m/abc/on-the-way`, WEB)).toBe(
      `${WEB}/m/abc/on-the-way`,
    )
  })

  it("본 화면이 없거나 우리 것이 아니면 처음 화면을 연다", () => {
    expect(whereToReopen(null, WEB)).toBe(WEB)
    expect(whereToReopen("about:blank", WEB)).toBe(WEB)
    expect(whereToReopen("https://evil.example/", WEB)).toBe(WEB)
  })
})
