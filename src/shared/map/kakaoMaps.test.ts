import { describe, expect, it, vi } from "vitest"

import { createKakaoMapScript, type KakaoMaps } from "./kakaoMaps"

type FakeScript = {
  src: string
  async: boolean
  onload: (() => void) | null
  onerror: (() => void) | null
}

/** 스크립트 태그를 꽂기만 하고 실제로 받지는 않는 가짜 페이지. */
function fakePage() {
  const scripts: FakeScript[] = []
  const page = {
    createElement: () => ({
      src: "",
      async: false,
      onload: null,
      onerror: null,
    }),
    head: { appendChild: (script: FakeScript) => scripts.push(script) },
  } as unknown as Pick<Document, "createElement" | "head">
  return { page, scripts }
}

/** 스크립트가 올려 두는 지도. 여기서는 `load` 만 쓴다. */
function fakeMaps(): KakaoMaps {
  return { load: (onReady: () => void) => onReady() } as KakaoMaps
}

describe("카카오 지도 스크립트", () => {
  it("지도 키를 실어 스크립트를 꽂고, 지도 본체까지 받으면 성공을 알린다", () => {
    const { page, scripts } = fakePage()
    const onDone = vi.fn()

    createKakaoMapScript(page, "map-key", fakeMaps)(onDone)
    expect(scripts[0].src).toContain("appkey=map-key")
    expect(scripts[0].src).toContain("autoload=false")
    expect(onDone).not.toHaveBeenCalled()

    scripts[0].onload?.()
    expect(onDone).toHaveBeenCalledExactlyOnceWith(true)
  })

  it("지도 키가 없으면 스크립트를 꽂지 않고 실패를 알린다", () => {
    const { page, scripts } = fakePage()
    const onDone = vi.fn()

    createKakaoMapScript(page, undefined, fakeMaps)(onDone)

    expect(scripts).toHaveLength(0)
    expect(onDone).toHaveBeenCalledExactlyOnceWith(false)
  })

  it("브라우저가 아니면 실패를 알린다", () => {
    const onDone = vi.fn()

    createKakaoMapScript(undefined, "map-key", fakeMaps)(onDone)

    expect(onDone).toHaveBeenCalledExactlyOnceWith(false)
  })

  it("스크립트를 받지 못하면 실패를 알린다", () => {
    const { page, scripts } = fakePage()
    const onDone = vi.fn()
    createKakaoMapScript(page, "map-key", fakeMaps)(onDone)

    scripts[0].onerror?.()

    expect(onDone).toHaveBeenCalledExactlyOnceWith(false)
  })

  it("스크립트는 왔는데 지도가 없으면 실패를 알린다", () => {
    const { page, scripts } = fakePage()
    const onDone = vi.fn()
    createKakaoMapScript(page, "map-key", () => undefined)(onDone)

    scripts[0].onload?.()

    expect(onDone).toHaveBeenCalledExactlyOnceWith(false)
  })
})
