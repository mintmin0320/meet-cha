// 지도에 내 위치 스펙(docs/specs/map-my-location.md)의 완료 조건을 실제 브라우저로 확인한다.
//
//   pnpm e2e:map-my-location                                  배포 주소에서
//   E2E_BASE_URL=http://localhost:3000 pnpm e2e:map-my-location   로컬에서
//
// 한 번에 경로 조회 하루 한도를 1회 쓴다.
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

/** 여의도 한강공원 */
const PARK = { longitude: 126.9345, latitude: 37.5285 }
/** 거기서 동쪽으로 350m 쯤 */
const PARK_EAST = { longitude: 126.9385, latitude: 37.5285 }
/** 다시 북쪽으로 55m 쯤 — 지도가 따라가지 않아도 지도 안에 남는 거리다 */
const PARK_NORTH = { longitude: 126.9385, latitude: 37.529 }

async function open({ blockMap = false, at = null } = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: "ko-KR",
    ...(at
      ? { permissions: ["geolocation"], geolocation: { ...at, accuracy: 20 } }
      : {}),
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

const dot = (page) => page.locator('[data-map-mark="dot"]')
const pin = (page) => page.locator('[data-map-mark="pin"]')

/** 표시가 가리키는 좌표. 지도가 따라 움직이면 화면 위 자리는 그대로라서 좌표로 본다. */
async function markAt(mark) {
  const [longitude, latitude] = (await mark.getAttribute("data-at"))
    .split(",")
    .map(Number)
  return { longitude, latitude }
}

async function waitUntilAt(mark, { longitude, latitude }) {
  await mark
    .and(mark.page().locator(`[data-at="${longitude},${latitude}"]`))
    .waitFor({ timeout: 15000 })
    .catch(() => {})
  return markAt(mark)
}

const isAt = (found, wanted) =>
  found.longitude === wanted.longitude && found.latitude === wanted.latitude

/** 표시의 한가운데가 지도 자리 안에 있는가, 그리고 지도 한가운데에서 얼마나 떨어져 있는가(px). */
async function onMap(page, mark) {
  const map = await page.locator("[data-map]").boundingBox()
  const box = await mark.boundingBox()
  if (!map || !box) return { inside: false, offCenter: Infinity }
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  return {
    inside:
      x >= map.x &&
      x <= map.x + map.width &&
      y >= map.y &&
      y <= map.y + map.height,
    offCenter: Math.hypot(
      x - (map.x + map.width / 2),
      y - (map.y + map.height / 2),
    ),
  }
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

  const located = await open({ at: PARK })
  await dot(located).waitFor({ timeout: 20000 })
  await located.waitForTimeout(1500)
  let where = await onMap(located, dot(located))
  check(
    "위치를 허락한 브라우저에서 시작 화면에 지도와 내 위치 점이 보이고, 지도가 그곳을 비춘다",
    isAt(await markAt(dot(located)), PARK) &&
      where.inside &&
      where.offCenter < 12 &&
      (await countTiles(located)) >= 1,
    `지도 한가운데에서 ${Math.round(where.offCenter)}px`,
  )

  await located.context().setGeolocation({ ...PARK_EAST, accuracy: 20 })
  let moved = await waitUntilAt(dot(located), PARK_EAST)
  await located.waitForTimeout(1000)
  where = await onMap(located, dot(located))
  check(
    "브라우저의 위치를 바꾸면 새로 고치지 않아도 점이 그 자리로 옮겨 가고, 지도가 따라간다",
    isAt(moved, PARK_EAST) && where.offCenter < 12,
    `${moved.longitude},${moved.latitude} · 지도 한가운데에서 ${Math.round(where.offCenter)}px`,
  )

  check(
    "내 위치를 보여 주는 동안 지도에 「현재 위치가 맞나요?」가 떠 있다",
    await located.getByText("현재 위치가 맞나요?").isVisible(),
  )
  check(
    "만날 곳을 정하기 전에는 지도에 전환 버튼이 없다",
    (await located
      .getByRole("button", { name: "만날 곳", exact: true })
      .count()) === 0,
  )

  await pickAddress(located, "만날 곳 입력하기", "강남대로 396")
  await pin(located).waitFor({ timeout: 15000 })
  await located.waitForTimeout(1500)
  where = await onMap(located, pin(located))
  check(
    "만날 곳을 정하면 지도가 만날 곳으로 옮겨 가 가까이에서 보여 주고, 「만날 곳이 맞나요?」가 뜬다",
    where.inside &&
      where.offCenter < 40 &&
      (await located.getByText("만날 곳이 맞나요?").isVisible()),
    `만날 곳 ${await pin(located).getAttribute("data-at")} · 지도 한가운데에서 ${Math.round(where.offCenter)}px`,
  )

  await located.getByRole("button", { name: "내 위치", exact: true }).click()
  await located.waitForTimeout(1500)
  where = await onMap(located, dot(located))
  check(
    "전환 버튼으로 「내 위치」를 고르면 지도가 내 위치로 돌아간다",
    where.offCenter < 12 &&
      (await located.getByText("현재 위치가 맞나요?").isVisible()),
    `지도 한가운데에서 ${Math.round(where.offCenter)}px`,
  )

  // 지도를 손으로 끈다
  const mapBox = await located.locator("[data-map]").boundingBox()
  await located.mouse.move(mapBox.x + 100, mapBox.y + 120)
  await located.mouse.down()
  await located.mouse.move(mapBox.x + 150, mapBox.y + 140, { steps: 8 })
  await located.mouse.up()
  await located.waitForTimeout(800)
  await located.context().setGeolocation({ ...PARK_NORTH, accuracy: 20 })
  moved = await waitUntilAt(dot(located), PARK_NORTH)
  await located.waitForTimeout(1000)
  where = await onMap(located, dot(located))
  check(
    "지도를 손으로 옮긴 뒤에는 점이 움직여도 지도가 따라가지 않는다",
    isAt(moved, PARK_NORTH) && where.offCenter > 30,
    `점이 지도 한가운데에서 ${Math.round(where.offCenter)}px`,
  )

  await located.getByRole("button", { name: "내 위치", exact: true }).click()
  await located.waitForTimeout(1500)
  where = await onMap(located, dot(located))
  check(
    "손으로 옮긴 뒤에도 「내 위치」를 다시 누르면 지도가 내 위치로 돌아간다",
    where.offCenter < 12,
    `지도 한가운데에서 ${Math.round(where.offCenter)}px`,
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
