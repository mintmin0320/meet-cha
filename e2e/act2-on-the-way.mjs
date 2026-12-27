// 2막 스펙(docs/specs/act2-on-the-way.md)의 완료 조건을 실제 브라우저로 확인한다.
//
//   pnpm e2e:act2-on-the-way                                 배포 주소에서
//   E2E_BASE_URL=http://localhost:3000 pnpm e2e:act2-on-the-way   로컬에서
//
// 한 번 돌릴 때마다 경로 조회 하루 한도를 1회 쓴다 — 커밋마다 돌리지 않는다.
// 지금은 1단계(자리 기간 · 자리 없는 브라우저의 결과 보기)까지 본다. 단계가 끝날 때마다 조건을 더한다.
import { chromium } from "playwright-core"

import {
  BASE,
  check,
  deleteMeeting,
  pickAddress,
  report,
  stopped,
} from "./helpers.mjs"

const PRIZE = "저녁은 네가 사기"
const FIXED_PRIZES = ["카페 음료 사주기", "영화 티켓 반띵"]
const DAY_SECONDS = 60 * 60 * 24

const browser = await chromium.launch({ channel: "chrome", headless: true })
/** 브라우저 하나에 사람 하나 — 쿠키가 섞이지 않게 따로 연다. */
async function openPerson() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: "ko-KR",
  })
  return context.newPage()
}

/** 이 사람이 가진 자리가 언제 끝나는가(초). 자리가 없으면 null. */
async function seatExpiry(page, meetingId) {
  const cookies = await page.context().cookies(`${BASE}/m/${meetingId}`)
  const seat = cookies.find((cookie) => cookie.name.endsWith(meetingId))
  return seat ? seat.expires : null
}

let meetingId = null
try {
  const traveler = await openPerson()
  const receiver = await openPerson()
  const outsider = await openPerson()

  // 가는 사람이 약속을 만들고 준비를 마친다
  await traveler.goto(`${BASE}/address-search`)
  await pickAddress(traveler, "출발지 입력하기", "세종대로 110")
  await pickAddress(traveler, "만날 곳 입력하기", "강남대로 396")
  await traveler.getByRole("button", { name: "경로 알아보기" }).click()
  await traveler.waitForURL(/\/m\/[^/]+\/route-choice/, { timeout: 40000 })
  meetingId = traveler.url().match(/\/m\/([^/]+)\//)[1]
  const inviteUrl = `${BASE}/m/${meetingId}`

  await traveler.locator("ul > li button[aria-pressed]").first().click()
  await traveler.getByRole("button", { name: "여정 계산하기" }).click()
  await traveler.waitForURL(/route-result/, { timeout: 20000 })
  await traveler.getByRole("link", { name: "뽑기 만들기" }).click()
  await traveler.waitForURL(/gacha-create$/, { timeout: 20000 })
  await traveler.getByRole("button", { name: "뽑기에 넣을 조건 적기" }).click()
  await traveler.getByLabel("뽑기에 넣을 조건", { exact: true }).fill(PRIZE)
  await traveler.getByRole("button", { name: "뽑기에 넣기" }).click()
  await traveler.getByRole("button", { name: "뽑기 등록하기" }).click()
  await traveler.waitForURL(/message-choice/, { timeout: 30000 })
  const note = await traveler
    .locator("ul > li button[aria-pressed]")
    .first()
    .innerText()
  await traveler.getByRole("button", { name: note }).click()
  await traveler.getByRole("button", { name: "메시지 선택" }).click()
  await traveler.waitForURL(/\/share$/, { timeout: 20000 })

  // 받는 사람이 들어온다 — 자리가 다 찬다
  await receiver.goto(inviteUrl)
  await receiver.getByRole("button", { name: "뽑으러 가기" }).click()
  const drawButton = receiver.getByRole("button", { name: "RANDOM!" })
  await drawButton.waitFor({ timeout: 15000 })

  // 자리 기간
  const firstExpiry = await seatExpiry(receiver, meetingId)
  const now = Date.now() / 1000
  check(
    "받은 자리는 90일 동안 유효하다",
    firstExpiry !== null &&
      firstExpiry > now + 89 * DAY_SECONDS &&
      firstExpiry < now + 91 * DAY_SECONDS,
    firstExpiry ? `${Math.round((firstExpiry - now) / DAY_SECONDS)}일` : "없음",
  )
  await receiver.waitForTimeout(2500)
  await receiver.reload()
  await drawButton.waitFor({ timeout: 15000 })
  const laterExpiry = await seatExpiry(receiver, meetingId)
  check(
    "약속을 다시 열면 자리가 그때부터 다시 90일이다",
    laterExpiry !== null && firstExpiry !== null && laterExpiry > firstExpiry,
    `${Math.round((laterExpiry - firstExpiry) * 10) / 10}초 늘었다`,
  )

  // 자리가 없는 브라우저 — 뽑기 전
  await outsider.goto(inviteUrl)
  check(
    "자리가 없는 브라우저는 아직 안 뽑힌 약속에서 「자리가 다 찼어요」를 본다",
    await outsider.getByText("자리가 다 찼어요").isVisible(),
  )

  // 받는 사람이 뽑는다
  await receiver.keyboard.press("Escape")
  if (await receiver.getByText("친구가 남긴 한마디").isVisible()) {
    await receiver.mouse.click(5, 5)
  }
  await drawButton.click({ force: true })
  await receiver.getByText("뽑기 결과").waitFor({ timeout: 30000 })
  const receiverText = await receiver.locator("body").innerText()
  const drawn = [PRIZE, ...FIXED_PRIZES].find(
    (prize) =>
      receiverText.lastIndexOf(prize) > receiverText.indexOf("뽑기 결과"),
  )

  // 자리가 없는 브라우저 — 뽑은 뒤
  const response = await outsider.goto(inviteUrl)
  const sent = await response.text()
  const shown = await outsider.locator("main").innerText()
  check(
    "자리가 없는 브라우저는 뽑힌 약속의 결과를 본다",
    Boolean(drawn) && shown.includes("뽑기 결과") && shown.includes(drawn),
    drawn,
  )
  check(
    "그 브라우저가 받는 응답에 가는 사람의 한마디가 없다",
    !sent.includes(note),
  )
  check(
    "결과만 읽는다 — 누를 것이 없고 자리도 생기지 않는다",
    (await outsider.getByRole("button").count()) === 0 &&
      (await seatExpiry(outsider, meetingId)) === null,
  )
} catch (error) {
  stopped(error)
} finally {
  if (meetingId) await deleteMeeting(meetingId)
  await browser.close()
  report()
}
