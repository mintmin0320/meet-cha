// 1막 스펙(docs/specs/act1-make-and-draw.md)의 완료 조건을 실제 브라우저 셋으로 확인한다.
//
//   pnpm e2e                                 배포 주소에서
//   E2E_BASE_URL=http://localhost:3000 pnpm e2e   로컬에서
//
// 한 번 돌릴 때마다 경로 조회 하루 한도를 1회 쓴다 — 커밋마다 돌리지 않는다.
// 이 머신에 깔린 크롬을 쓴다. 저장소 키가 환경에 있으면 시험으로 만든 약속을 지운다.
import { chromium } from "playwright-core"

import {
  BASE,
  check,
  checkPressedOnce,
  deleteMeeting,
  isNear,
  pickAddress,
  readSaved,
  report,
  roomAboveButton,
  stopped,
} from "./helpers.mjs"

const PRIZE = "저녁은 네가 사기"
const FIXED_PRIZES = ["카페 음료 사주기", "영화 티켓 반띵"]

const browser = await chromium.launch({ channel: "chrome", headless: true })
/** 이 브라우저가 그 약속의 자리를 가졌는가. */
async function hasSeat(page, id) {
  const cookies = await page.context().cookies()
  return cookies.some((cookie) => cookie.name === `meetcha_seat_${id}`)
}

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
  const waiting = receiver.getByText("친구가 영수증을 마저 쓰고 있어요")
  await waiting.waitFor({ timeout: 15000 })
  check(
    "링크를 열면 문 없이 약속이 보이고, 여는 것만으로 자리가 생기지 않는다",
    (await receiver.getByRole("button", { name: "뽑으러 가기" }).count()) ===
      0 && !(await hasSeat(receiver, meetingId)),
  )
  check(
    "가는 사람이 준비를 마치기 전에는 뽑을 수 없다",
    (await receiver.getByRole("button", { name: "뽑아서 갚기" }).count()) === 0,
  )

  check(
    "경로를 고르기 전에는 영수증에 0원이나 0회를 적지 않는다",
    (await receiver.getByText("어떤 길로 올지 고르고 있어요").isVisible()) &&
      !(await receiver.getByText("교통비").isVisible()),
  )

  // 다른 사람들 — 링크는 여러 명이 본다
  const third = await openPerson()
  await latecomer.goto(inviteUrl)
  await third.goto(inviteUrl)
  check(
    "브라우저 셋이 친구 링크를 열어도 모두 약속을 본다 — 「자리가 다 찼어요」가 나오지 않는다",
    (await latecomer
      .getByText("친구가 영수증을 마저 쓰고 있어요")
      .isVisible()) &&
      (await third.getByText("친구가 영수증을 마저 쓰고 있어요").isVisible()) &&
      !(await third.getByText("자리가 다 찼어요").isVisible()),
  )
  await third.context().close()

  // 가는 사람: 경로 → 조건 → 한마디 → 공유
  await routes.first().click()
  await checkPressedOnce(
    traveler,
    traveler.getByRole("button", { name: "이 길로 갈게요" }),
    "이 길로 갈게요",
  )
  await traveler.waitForURL(/route-result/, { timeout: 20000 })
  await checkPressedOnce(
    traveler,
    traveler.getByRole("link", { name: "갚을 것 정하기" }),
    "갚을 것 정하기",
    (request) => /gacha-create(\?|$)/.test(request.url()),
  )
  await traveler.waitForURL(/gacha-create$/, { timeout: 20000 })
  const prizeField = traveler.getByLabel("캡슐에 넣을 조건")
  await prizeField.fill("가".repeat(30))
  await prizeField.press("Enter")
  await traveler.waitForTimeout(1000)
  check(
    "조건을 적다가 Enter 를 눌러도 저장되지 않는다 — 넣은 조건은 못 바꾼다",
    /gacha-create$/.test(traveler.url()),
  )
  const prizeRoom = await roomAboveButton(
    traveler,
    "캡슐에 넣기",
    "form ul, form textarea",
  )
  check(
    "짧은 화면에서도 「캡슐에 넣기」가 가장 긴 조건과 나머지 캡슐을 덮지 않는다",
    prizeRoom >= 0,
    `사이 ${Math.round(prizeRoom)}px`,
  )
  await prizeField.fill(PRIZE)
  await checkPressedOnce(
    traveler,
    traveler.getByRole("button", { name: "캡슐에 넣기" }),
    "캡슐에 넣기",
  )
  await traveler.waitForURL(/message-choice/, { timeout: 30000 })
  const note = await traveler
    .locator("ul > li button[aria-pressed]")
    .first()
    .innerText()
  await traveler.getByRole("button", { name: note }).click()
  await checkPressedOnce(
    traveler,
    traveler.getByRole("button", { name: "영수증에 적기" }),
    "영수증에 적기",
  )
  await traveler.waitForURL(/\/share$/, { timeout: 20000 })
  check(
    "가는 사람이 주소부터 공유 화면까지 막힘 없이 간다",
    await traveler.getByRole("heading", { name: "준비가 됐어요" }).isVisible(),
  )

  // 공유 창이 닫혔다고 알려 주지 않는 기기를 흉내 낸다
  await traveler.evaluate(() => {
    window.shareCalls = 0
    navigator.share = (sent) => {
      window.shareCalls += 1
      window.shareSent = sent
      return new Promise(() => {})
    }
  })
  const shareButton = traveler.getByRole("button", {
    name: "친구에게 영수증 보내기",
  })
  const shareBox = await shareButton.boundingBox()
  const pressShare = () =>
    traveler.mouse.click(
      shareBox.x + shareBox.width / 2,
      shareBox.y + shareBox.height / 2,
    )
  await pressShare()
  const shareWaiting = await shareButton
    .locator("[data-waiting]")
    .waitFor({ timeout: 300 })
    .then(() => true)
    .catch(() => false)
  await pressShare()
  const shareCalls = await traveler.evaluate(() => window.shareCalls)
  await traveler.waitForTimeout(3500)
  check(
    "「친구에게 영수증 보내기」를 누르면 기다리는 표시가 보이고 공유 창은 한 번만 부른다. 답이 없어도 버튼은 다시 풀린다",
    shareWaiting && shareCalls === 1 && (await shareButton.isEnabled()),
    `표시: ${shareWaiting}, 부름: ${shareCalls}번`,
  )

  // 초대가 메신저에서 보이는 모습 — 쿠키 없는 방문자(미리보기 수집기)로 읽는다
  const shareSent = await traveler.evaluate(() => window.shareSent)
  check(
    "공유하면 한마디와 걸리는 시간이 링크와 같이 간다",
    /\n.*(분|시간).* 갈 거야$/.test(shareSent?.text ?? "") &&
      shareSent?.url?.endsWith(`/m/${meetingId}`),
    JSON.stringify(shareSent),
  )
  const collector = {
    "User-Agent": "facebookexternalhit/1.1; kakaotalk-scrap/1.0;",
  }
  const inviteHtml = await (
    await fetch(`${BASE}/m/${meetingId}`, { headers: collector })
  ).text()
  const metaOf = (name) =>
    inviteHtml.match(new RegExp(`property="${name}" content="([^"]*)"`))?.[1]
  const inviteHead = inviteHtml.slice(0, inviteHtml.indexOf("</head>"))
  check(
    "초대 링크의 미리보기가 걸리는 시간을 말하고, 장소는 말하지 않는다",
    /^친구가 .+ 걸려서 와요$/.test(metaOf("og:title") ?? "") &&
      !/세종대로|강남대로/.test(inviteHead),
    metaOf("og:title"),
  )
  const imagePath = new URL(metaOf("og:image") ?? "/none", BASE)
  const image = await fetch(`${BASE}${imagePath.pathname}${imagePath.search}`)
  check(
    "미리보기 그림이 뜬다",
    image.ok && image.headers.get("content-type") === "image/png",
    `${image.status} ${imagePath.pathname}`,
  )

  // 링크가 곧 자리다 스펙(docs/specs/link-seats.md) 1단계 — 화면에서 나갔다 와도 하던 약속으로 돌아간다
  await traveler.goto(`${BASE}/address-search`)
  const ongoing = traveler.locator("[data-ongoing] a")
  await ongoing
    .first()
    .waitFor({ timeout: 15000 })
    .catch(() => {})
  check(
    "약속을 만든 브라우저의 시작 화면에 「진행 중인 약속」이 뜬다 — 만날 곳과 어디까지 왔는지가 보인다",
    (await ongoing.count()) === 1 &&
      (await ongoing.first().getAttribute("data-ongoing-status")) ===
        "waitingDraw",
    await ongoing
      .first()
      .innerText()
      .catch(() => "없음"),
  )
  await checkPressedOnce(
    traveler,
    ongoing.first(),
    "진행 중인 약속",
    (request) => request.isNavigationRequest(),
  )
  await traveler.waitForURL(/\/share$/, { timeout: 20000 }).catch(() => {})
  check(
    "「진행 중인 약속」을 누르면 하던 걸음의 화면으로 간다",
    /\/share$/.test(traveler.url()),
    traveler.url(),
  )
  // 2단계 — 내 링크를 열면 다른 브라우저에서도 가는 사람이다
  const myLink = await traveler
    .locator("[data-my-link]")
    .getAttribute("data-my-link")
    .catch(() => null)
  const otherDevice = await openPerson()
  if (myLink) {
    await otherDevice.goto(myLink)
    await otherDevice.waitForURL(/\/share$/, { timeout: 20000 }).catch(() => {})
  }
  check(
    "다른 브라우저에서 내 링크를 열면 가는 사람으로 들어간다",
    Boolean(myLink) && /\/share$/.test(otherDevice.url()),
    otherDevice.url(),
  )
  const stranger = await openPerson()
  await stranger.goto(`${BASE}/m/${meetingId}/mine/not-a-real-seat`)
  await stranger.waitForURL(new RegExp(`/m/${meetingId}`), { timeout: 20000 })
  check(
    "증명이 틀린 내 링크로는 가는 사람이 되지 못한다",
    !/\/share$/.test(stranger.url()) &&
      (await stranger.locator("[data-my-link]").count()) === 0,
    stranger.url(),
  )

  await latecomer.goto(`${BASE}/address-search`)
  await latecomer
    .getByText("이번 고생은 어디까지인가요?")
    .waitFor({ timeout: 15000 })
  check(
    "자리가 없는 브라우저의 시작 화면에는 「진행 중인 약속」이 없다",
    (await latecomer.locator("[data-ongoing]").count()) === 0,
  )

  // 받는 사람: 기다리던 화면이 저절로 열리고 영수증에 한마디가 적혀 있다
  const drawButton = receiver.getByRole("button", { name: "뽑아서 갚기" })
  await receiver
    .getByText("친구가 남긴 한마디")
    .waitFor({ timeout: 20000 })
    .catch(() => {})
  check(
    "기다리던 받는 사람에게 준비가 끝나면 영수증에 한마디가 저절로 적힌다",
    await receiver.getByText(note).isVisible(),
  )

  // 가는 사람은 뽑는 화면에 들어가지 못한다
  const travelerAgain = await traveler.context().newPage()
  await travelerAgain.goto(inviteUrl)
  check(
    "가는 사람이 자기 링크를 열면 뽑는 화면이 아니라 공유 화면으로 간다",
    /\/share$/.test(travelerAgain.url()),
  )
  await travelerAgain.close()

  // 받는 사람과 또 한 사람이 같이 누른다 — 뽑기는 먼저 누른 한 사람의 것이다
  await latecomer.goto(inviteUrl)
  const lateDrawButton = latecomer.getByRole("button", { name: "뽑아서 갚기" })
  await lateDrawButton.waitFor({ timeout: 20000 })
  await Promise.all([
    drawButton.click({ force: true }),
    lateDrawButton.click({ force: true }),
  ])
  await receiver.getByText("갚으면 돼요").waitFor({ timeout: 40000 })
  await latecomer.getByText("갚으면 돼요").waitFor({ timeout: 40000 })
  const resultText = await receiver.locator("body").innerText()
  const resultRoom = await roomAboveButton(
    receiver,
    "영수증에 붙이기",
    "[role=dialog] p",
    "나".repeat(30),
  )
  check(
    "짧은 화면에서도 「영수증에 붙이기」가 가장 긴 결과를 덮지 않는다",
    resultRoom >= 0,
    `사이 ${Math.round(resultRoom)}px`,
  )
  const drawn = [PRIZE, ...FIXED_PRIZES].find(
    (prize) =>
      resultText.lastIndexOf(prize) > resultText.indexOf("갚으면 돼요"),
  )
  check("받는 사람이 뽑아 결과를 본다", Boolean(drawn), drawn)
  const seats = [
    await hasSeat(receiver, meetingId),
    await hasSeat(latecomer, meetingId),
  ]
  check(
    "둘이 같이 눌러도 결과는 하나다 — 한 사람만 뽑는 자리를 받고, 둘 다 같은 결과를 본다",
    Boolean(drawn) &&
      (await latecomer.locator("body").innerText()).includes(drawn) &&
      seats.filter(Boolean).length === 1,
    `자리: ${JSON.stringify(seats)}`,
  )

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
  await receiver.getByText("갚으면 돼요").waitFor({ timeout: 15000 })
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
  stopped(error)
} finally {
  await browser.close()
  if (meetingId) await deleteMeeting(meetingId)
}

report()
