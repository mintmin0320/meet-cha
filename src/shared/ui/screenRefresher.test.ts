import { describe, expect, it } from "vitest"

import { createScreenRefresher } from "./screenRefresher"

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

function setup() {
  let visible = true
  let refreshed = 0
  let timer: (() => void) | null = null
  const asks: ((reached: boolean) => void)[] = []
  const refresher = createScreenRefresher({
    isVisible: () => visible,
    reaches: () => new Promise((resolve) => asks.push(resolve)),
    refresh() {
      refreshed += 1
    },
    setTimer(run) {
      timer = run
      return 1
    },
    clearTimer() {
      timer = null
    },
  })
  return {
    refresher,
    asks,
    refreshed: () => refreshed,
    timer: () => timer,
    show(next: boolean) {
      visible = next
    },
  }
}

describe("화면을 다시 받는다", () => {
  it("서버에 닿는 것을 확인한 뒤에 받는다", async () => {
    const { refresher, asks, refreshed } = setup()
    refresher.ask()
    await settle()
    expect(refreshed()).toBe(0)
    asks[0](true)
    await settle()
    expect(refreshed()).toBe(1)
  })

  it("닿지 않으면 보던 화면을 두고, 잠시 뒤 다시 물어 닿으면 받는다", async () => {
    const { refresher, asks, refreshed, timer } = setup()
    refresher.ask()
    asks[0](false)
    await settle()
    expect(refreshed()).toBe(0)

    timer()?.()
    asks[1](true)
    await settle()
    expect(refreshed()).toBe(1)
  })

  it("가려져 있으면 묻지도 않고, 물어보는 사이 가려졌으면 받지 않는다", async () => {
    const { refresher, asks, refreshed, show } = setup()
    show(false)
    refresher.ask()
    expect(asks).toHaveLength(0)

    show(true)
    refresher.ask()
    show(false)
    asks[0](true)
    await settle()
    expect(refreshed()).toBe(0)
  })

  it("물어보는 중에 또 때가 와도 겹쳐 묻지 않는다", () => {
    const { refresher, asks } = setup()
    refresher.ask()
    refresher.ask()
    expect(asks).toHaveLength(1)
  })

  it("화면을 떠났으면 늦게 온 답에도 받지 않고, 다시 묻지도 않는다", async () => {
    const answered = setup()
    answered.refresher.ask()
    answered.refresher.stop()
    answered.asks[0](true)
    await settle()
    expect(answered.refreshed()).toBe(0)

    const waiting = setup()
    waiting.refresher.ask()
    waiting.asks[0](false)
    await settle()
    waiting.refresher.stop()
    expect(waiting.timer()).toBeNull()
  })
})
