import { describe, expect, it, vi } from "vitest"

import { createMapLoader, type MapScript } from "./mapLoader"

/** 불러오기를 손으로 끝낼 수 있는 가짜 스크립트. */
function fakeScript() {
  const answers: Array<(ok: boolean) => void> = []
  const loadScript: MapScript = (onDone) => {
    answers.push(onDone)
  }
  return { loadScript, answers }
}

describe("지도 불러오기", () => {
  it("지도를 쓰는 화면이 없으면 스크립트를 불러오지 않는다", () => {
    const { loadScript, answers } = fakeScript()
    const loader = createMapLoader(loadScript)

    expect(loader.getSnapshot()).toBe("idle")
    expect(answers).toHaveLength(0)
  })

  it("첫 화면이 뜨면 불러오기 시작하고, 끝나면 화면에 알린다", () => {
    const { loadScript, answers } = fakeScript()
    const loader = createMapLoader(loadScript)
    const onChange = vi.fn()

    loader.subscribe(onChange)
    expect(loader.getSnapshot()).toBe("loading")

    answers[0](true)
    expect(loader.getSnapshot()).toBe("ready")
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it("화면이 둘이어도, 떠났다 다시 와도 스크립트는 한 번만 불러온다", () => {
    const { loadScript, answers } = fakeScript()
    const loader = createMapLoader(loadScript)

    const leave = loader.subscribe(() => {})
    loader.subscribe(() => {})
    leave()
    loader.subscribe(() => {})
    answers[0](true)
    loader.subscribe(() => {})

    expect(answers).toHaveLength(1)
  })

  it("못 불러오면 던지지 않고 실패 상태로 전한다", () => {
    const { loadScript, answers } = fakeScript()
    const loader = createMapLoader(loadScript)
    const onChange = vi.fn()
    loader.subscribe(onChange)

    answers[0](false)

    expect(loader.getSnapshot()).toBe("failed")
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it("스크립트가 그 자리에서 바로 실패해도 실패 상태가 된다", () => {
    const loader = createMapLoader((onDone) => onDone(false))

    loader.subscribe(() => {})

    expect(loader.getSnapshot()).toBe("failed")
  })

  it("실패한 뒤에는 다시 불러오지 않는다", () => {
    const { loadScript, answers } = fakeScript()
    const loader = createMapLoader(loadScript)
    loader.subscribe(() => {})
    answers[0](false)

    loader.subscribe(() => {})

    expect(answers).toHaveLength(1)
    expect(loader.getSnapshot()).toBe("failed")
  })

  it("뒤늦게 온 두 번째 답은 결과를 뒤집지 못한다", () => {
    const { loadScript, answers } = fakeScript()
    const loader = createMapLoader(loadScript)
    const onChange = vi.fn()
    loader.subscribe(onChange)

    answers[0](false)
    answers[0](true)

    expect(loader.getSnapshot()).toBe("failed")
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it("떠난 화면에는 알리지 않는다", () => {
    const { loadScript, answers } = fakeScript()
    const loader = createMapLoader(loadScript)
    const onChange = vi.fn()
    const leave = loader.subscribe(onChange)

    leave()
    answers[0](true)

    expect(onChange).not.toHaveBeenCalled()
  })

  it("서버에서는 언제나 아직 불러오지 않은 상태다", () => {
    const loader = createMapLoader((onDone) => onDone(true))
    loader.subscribe(() => {})

    expect(loader.getServerSnapshot()).toBe("idle")
  })
})
