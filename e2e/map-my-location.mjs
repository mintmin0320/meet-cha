// 지도에 내 위치 스펙(docs/specs/map-my-location.md)의 완료 조건을 실제 브라우저로 확인한다.
//
//   pnpm e2e:map-my-location                                  배포 주소에서
//   E2E_BASE_URL=http://localhost:3000 pnpm e2e:map-my-location   로컬에서
//
// 한 번에 경로 조회 하루 한도를 1회 쓴다.
// 내 위치 점과 만날 곳 표시(5단계)는 아직 없다 — 그 조건은 5단계에서 여기에 더한다.
import { chromium } from "playwright-core"

import {
  BASE,
  check,
  deleteMeeting,
  pickAddress,
  report,
  stopped,
} from "./helpers.mjs"

const browser = await chromium.launch({ channel: "chrome", headless: true })

async function open({ blockMap = false } = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: "ko-KR",
  })
  // 지도 스크립트만 막는다. 주소 검색 창은 다른 주소에서 온다.
  if (blockMap)
    await context.route(/dapi\.kakao\.com\/v2\/maps/, (route) => route.abort())
  const page = await context.newPage()
  await page.goto(`${BASE}/address-search`)
  return page
}

/** 지도 자리 안에 실제로 받아 온 지도 그림이 몇 장인가. */
async function countTiles(page) {
  return page
    .locator("[data-map] img")
    .evaluateAll(
      (images) => images.filter((image) => image.naturalWidth > 0).length,
    )
}

let meetingId = null
try {
  const traveler = await open()
  await traveler
    .locator('[data-map="ready"]')
    .waitFor({ timeout: 20000 })
    .catch(() => {})
  await traveler.waitForTimeout(2000)
  const tiles = await countTiles(traveler)
  const box = await traveler.locator("[data-map]").boundingBox()
  check(
    "시작 화면에 지도가 보인다",
    tiles >= 1 && box !== null && box.height >= 100,
    `지도 그림 ${tiles}장, ${Math.round(box?.width ?? 0)}×${Math.round(box?.height ?? 0)}`,
  )
  check(
    "위치를 허락하지 않아도 지도는 뜨고 주소 검색은 그대로 쓴다",
    tiles >= 1 &&
      (await traveler
        .getByRole("button", { name: /출발지 입력하기/ })
        .isVisible()),
  )

  const mapless = await open({ blockMap: true })
  await mapless
    .locator('[data-map="failed"]')
    .waitFor({ timeout: 20000 })
    .catch(() => {})
  const state = await mapless.locator("[data-map]").getAttribute("data-map")
  await pickAddress(mapless, "출발지 입력하기", "세종대로 110")
  await pickAddress(mapless, "만날 곳 입력하기", "강남대로 396")
  await mapless.getByRole("button", { name: "경로 알아보기" }).click()
  await mapless.waitForURL(/\/m\/[^/]+\/route-choice/, { timeout: 40000 })
  meetingId = mapless.url().match(/\/m\/([^/]+)\//)[1]
  const routeCount = await mapless
    .locator("ul > li button[aria-pressed]")
    .count()
  check(
    "지도를 불러오지 못하게 막아도 주소 검색으로 경로 후보까지 간다",
    state === "failed" && routeCount >= 1,
    `지도 ${state}, 후보 ${routeCount}개`,
  )
} catch (error) {
  stopped(error)
} finally {
  await browser.close()
  if (meetingId) await deleteMeeting(meetingId)
}

report()
