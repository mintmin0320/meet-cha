// 1막 스펙(docs/specs/act1-make-and-draw.md)의 완료 조건을 실제 브라우저 셋으로 확인한다.
//
//   pnpm e2e                                 배포 주소에서
//   E2E_BASE_URL=http://localhost:3000 pnpm e2e   로컬에서
//
// 한 번 돌릴 때마다 경로 조회 하루 한도를 1회 쓴다 — 커밋마다 돌리지 않는다.
// 이 머신에 깔린 크롬을 쓴다. 저장소 키가 환경에 있으면 시험으로 만든 약속을 지운다.
import { chromium } from "playwright-core"

const BASE = process.env.E2E_BASE_URL ?? "https://meet-cha.vercel.app"
const PRIZE = "저녁은 네가 사기"
const FIXED_PRIZES = ["카페 음료 사주기", "영화 티켓 반띵"]

const failures = []
function check(policy, passed, detail = "") {
  if (!passed) failures.push(policy)
  console.log(
    `${passed ? "통과" : "실패"}  ${policy}${detail ? `  (${detail})` : ""}`,
  )
}

/** 주소 검색 창은 페이지 안의 다른 출처 프레임이다. 입력 칸이 뜰 때까지 프레임을 뒤진다. */
async function pickAddress(page, fieldText, query) {
  await page.getByRole("button", { name: new RegExp(fieldText) }).click()

  let frame = null
  for (let tries = 0; tries < 40 && !frame; tries += 1) {
    for (const candidate of page.frames()) {
      const found = await candidate
        .locator("#region_name")
        .count()
        .catch(() => 0)
      if (found) frame = candidate
    }
    if (!frame) await page.waitForTimeout(500)
  }
  if (!frame) throw new Error("주소 검색 창의 입력 칸을 찾지 못했다")

  await frame.locator("#region_name").fill(query)
  await frame.locator("#region_name").press("Enter")
  const firstResult = frame.locator(".link_post").first()
  await firstResult.waitFor({ timeout: 15000 })
  await firstResult.click()
  await page.waitForTimeout(800)
}

/** 저장된 약속을 직접 읽는다. 저장소 키가 없으면 null — 그 확인은 건너뛴다. */
async function readSaved(table, query) {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) return null
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: {
      apikey: SUPABASE_SECRET_KEY,
      Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
    },
  })
  return response.ok ? response.json() : null
}

/** 두 좌표가 같은 동네인가. 주소 하나가 가리키는 점은 조회마다 조금씩 다를 수 있다. */
function isNear(coordinates, longitude, latitude) {
  return (
    Math.abs(coordinates?.longitude - longitude) < 0.01 &&
    Math.abs(coordinates?.latitude - latitude) < 0.01
  )
}

async function deleteMeeting(meetingId) {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
    console.log(
      `시험으로 만든 약속 ${meetingId} 이 남아 있다 (저장소 키가 없어 지우지 못했다)`,
    )
    return
  }
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/meetings?id=eq.${meetingId}`,
    {
      method: "DELETE",
      headers: {
        apikey: SUPABASE_SECRET_KEY,
        Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
      },
    },
  )
  console.log(`시험으로 만든 약속 ${meetingId} 지움: ${response.status}`)
}

const browser = await chromium.launch({ channel: "chrome", headless: true })
/** 브라우저 하나에 사람 하나 — 쿠키가 섞이지 않게 따로 연다. */
async function openPerson() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: "ko-KR",
  })
  return context.newPage()
}

let meetingId = null
try {
  const traveler = await openPerson()
  const receiver = await openPerson()
  const latecomer = await openPerson()

  // 가는 사람: 주소 → 경로 후보
  await traveler.goto(`${BASE}/address-search`)
  await pickAddress(traveler, "출발지 입력하기", "세종대로 110")
  await pickAddress(traveler, "만날 곳 입력하기", "강남대로 396")
  await traveler.getByRole("button", { name: "경로 알아보기" }).click()
  await traveler.waitForURL(/\/m\/[^/]+\/route-choice/, { timeout: 40000 })
  meetingId = traveler.url().match(/\/m\/([^/]+)\//)[1]
  const inviteUrl = `${BASE}/m/${meetingId}`

  const routes = traveler.locator("ul > li button[aria-pressed]")
  const routeCount = await routes.count()
  check(
    "경로 후보는 하나에서 다섯 개가 뜬다",
    routeCount >= 1 && routeCount <= 5,
    `${routeCount}개`,
  )

  // 현재 위치로 시작하기 스펙(docs/specs/start-from-my-location.md) 1단계 — 화면이 같아 여기서 같이 본다
  const savedDeparture = await readSaved(
    "participants",
    `meeting_id=eq.${meetingId}&seat=eq.0&select=departure`,
  )
  const savedSpot = await readSaved(
    "proposals",
    `meeting_id=eq.${meetingId}&select=place`,
  )
  if (savedDeparture && savedSpot) {
    const from = savedDeparture[0]?.departure?.coordinates
    const to = savedSpot[0]?.place?.coordinates
    check(
      "주소로 정한 출발 지점과 만날 곳의 좌표가 약속에 저장된다",
      isNear(from, 126.978, 37.566) && isNear(to, 127.028, 37.498),
      JSON.stringify({ from, to }),
    )
  } else {
    console.log("건너뜀  저장된 좌표 확인 (저장소 키가 없다)")
  }

  // 받는 사람: 가는 사람이 준비를 마치기 전에 들어온다
  await receiver.goto(inviteUrl)
  const joinButton = receiver.getByRole("button", { name: "뽑으러 가기" })
  check(
    "링크를 열기만 해서는 자리가 생기지 않고 들어가는 문이 보인다",
    await joinButton.isVisible(),
  )
  await joinButton.click()
  const waiting = receiver.getByRole("button", {
    name: "친구가 뽑기를 준비하고 있어요",
  })
  await waiting.waitFor({ timeout: 15000 })
  check(
    "가는 사람이 준비를 마치기 전에는 뽑을 수 없다",
    await waiting.isDisabled(),
  )

  // 세 번째 사람
  await latecomer.goto(inviteUrl)
  check(
    "자리가 찬 뒤에 온 사람은 「자리가 다 찼어요」를 본다",
    await latecomer.getByText("자리가 다 찼어요").isVisible(),
  )

  // 가는 사람: 경로 → 조건 → 한마디 → 공유
  await routes.first().click()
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
  check(
    "가는 사람이 주소부터 공유 화면까지 막힘 없이 간다",
    await traveler.getByText("모두 끝났어요").isVisible(),
  )

  // 받는 사람: 기다리던 화면이 저절로 열리고 한마디가 먼저 뜬다
  const drawButton = receiver.getByRole("button", { name: "RANDOM!" })
  await receiver
    .getByText("친구가 남긴 한마디")
    .waitFor({ timeout: 20000 })
    .catch(() => {})
  check(
    "기다리던 받는 사람에게 준비가 끝나면 한마디가 저절로 뜬다",
    await receiver.getByText(note).isVisible(),
  )
  await receiver.keyboard.press("Escape")
  if (await receiver.getByText("친구가 남긴 한마디").isVisible()) {
    await receiver.mouse.click(5, 5)
  }

  // 가는 사람은 뽑는 화면에 들어가지 못한다
  const travelerAgain = await traveler.context().newPage()
  await travelerAgain.goto(inviteUrl)
  check(
    "가는 사람이 자기 링크를 열면 뽑는 화면이 아니라 공유 화면으로 간다",
    /\/share$/.test(travelerAgain.url()),
  )
  await travelerAgain.close()

  // 받는 사람: 뽑는다
  await drawButton.click({ force: true })
  await receiver.waitForURL(new RegExp(`/m/${meetingId}$`), { timeout: 30000 })
  await receiver.getByText("뽑기 결과").waitFor({ timeout: 15000 })
  const resultText = await receiver.locator("body").innerText()
  const drawn = [PRIZE, ...FIXED_PRIZES].find(
    (prize) => resultText.lastIndexOf(prize) > resultText.indexOf("뽑기 결과"),
  )
  check("받는 사람이 뽑아 결과를 본다", Boolean(drawn), drawn)

  await traveler
    .getByText("친구가 뽑았어요")
    .waitFor({ timeout: 15000 })
    .catch(() => {})
  check(
    "가는 사람의 공유 화면에 같은 결과가 새로 고치지 않아도 뜬다",
    Boolean(drawn) &&
      (await traveler.locator("main").innerText()).includes(drawn),
  )

  await receiver.reload()
  await receiver.getByText("뽑기 결과").waitFor({ timeout: 15000 })
  check(
    "받는 사람이 다시 열어도 결과가 바뀌지 않고 다시 뽑을 수 없다",
    Boolean(drawn) &&
      (await receiver.locator("body").innerText()).includes(drawn) &&
      !(await drawButton.isVisible()),
  )

  const receiverPage = await receiver.content()
  check(
    "받는 사람의 화면에는 가는 사람의 출발 지점이 실리지 않는다",
    !receiverPage.includes("세종대로") && !receiverPage.includes("126.97"),
  )

  const missing = await latecomer.goto(`${BASE}/m/zzzzzzzzzz`)
  check(
    "없는 약속의 링크는 「약속을 찾을 수 없어요」를 보여 준다",
    missing.status() === 404 &&
      (await latecomer.getByText("약속을 찾을 수 없어요").isVisible()),
  )
} catch (error) {
  failures.push(`도중에 멈췄다: ${error.message}`)
  console.log(`멈춤  ${error.message}`)
} finally {
  await browser.close()
  if (meetingId) await deleteMeeting(meetingId)
}

if (failures.length > 0) {
  console.log(`\n실패 ${failures.length}건`)
  process.exitCode = 1
} else {
  console.log("\n모두 통과")
}
