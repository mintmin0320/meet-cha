// 현재 위치로 시작하기 스펙(docs/specs/start-from-my-location.md)의 완료 조건을 실제 브라우저로 확인한다.
//
//   pnpm e2e:start-from-my-location                                  배포 주소에서
//   E2E_BASE_URL=http://localhost:3000 pnpm e2e:start-from-my-location   로컬에서
//
// 브라우저에 위치를 줘서 돌린다. 한 번에 경로 조회 하루 한도를 1회 쓴다.
// 「위치를 거절한 브라우저에서 주소 검색으로 끝까지 간다」는 1막 스크립트가 확인한다 — 거기는 위치를 주지 않는다.
import { chromium } from "playwright-core"

import {
  agreeToAll,
  BASE,
  check,
  deleteMeeting,
  isNear,
  openStart,
  pickAddress,
  readSaved,
  report,
  stopped,
} from "./helpers.mjs"

/** 여의도 한강공원 — 도로명 주소가 없는 자리다. */
const PARK = { longitude: 126.9345, latitude: 37.5285 }

const browser = await chromium.launch({ channel: "chrome", headless: true })

/** 위치를 허락한 브라우저. 오차를 바꿔 가며 연다. */
async function openAt(accuracy, { agree = true } = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: "ko-KR",
    permissions: ["geolocation"],
    geolocation: { ...PARK, accuracy },
  })
  const page = await context.newPage()
  // 위치를 물었는지 센다
  await page.addInitScript(() => {
    const geolocation = navigator.geolocation
    for (const name of ["watchPosition", "getCurrentPosition"]) {
      const real = geolocation[name].bind(geolocation)
      geolocation[name] = (...args) => {
        window.locationAsked = (window.locationAsked ?? 0) + 1
        return real(...args)
      }
    }
  })
  if (agree) await openStart(page)
  else await page.goto(`${BASE}/address-search`)
  return page
}

const startHere = (page) => page.getByRole("button", { name: "여기서 출발" })
const departureField = (page) =>
  page.getByRole("button", { name: /주소 검색/ }).first()

async function countMeetings() {
  const saved = await readSaved("meetings", "select=id")
  return saved ? saved.length : null
}

let meetingId = null
try {
  const before = await countMeetings()

  // 개인정보 동의 스펙(docs/specs/privacy.md)
  const visitor = await openAt(20, { agree: false })
  const agree = visitor.getByRole("button", { name: /동의해요/ })
  await agree.waitFor({ timeout: 20000 })
  let asked = 0
  visitor.on("request", (request) => {
    if (request.method() === "POST") asked += 1
  })
  await visitor.waitForTimeout(3000)
  check(
    "동의하기 전에는 입력 칸이 없고 위치를 내보내지 않는다",
    asked === 0 &&
      (await visitor.evaluate(() => window.locationAsked ?? 0)) === 0 &&
      (await departureField(visitor).count()) === 0,
    `보낸 요청 ${asked}`,
  )
  await visitor.getByRole("link", { name: "개인정보 처리방침" }).click()
  await visitor.waitForURL(/\/privacy$/, { timeout: 20000 })
  check(
    "동의하기 전에 처리방침을 읽을 수 있고 문의할 메일이 있다",
    await visitor.locator('a[href^="mailto:"]').isVisible(),
  )
  await visitor.getByRole("link", { name: "처음으로" }).click()
  await visitor.getByRole("link", { name: "이용약관" }).click()
  await visitor.waitForURL(/\/terms$/, { timeout: 20000 })
  check(
    "동의하기 전에 이용약관을 읽을 수 있다",
    await visitor.getByRole("heading", { name: "이용약관" }).isVisible(),
  )
  await visitor.getByRole("link", { name: "처음으로" }).click()
  await visitor.getByRole("checkbox", { name: /이용약관/ }).check()
  await agree.click()
  await visitor.waitForTimeout(1500)
  check(
    "하나만 동의하면 넘어가지 않는다",
    asked === 0 && (await departureField(visitor).count()) === 0,
  )
  // 브라우저의 필수 표시를 떼고 보내도 서버가 받지 않는다
  await visitor.getByRole("checkbox", { name: /이용약관/ }).uncheck()
  await visitor.getByRole("checkbox", { name: /개인정보/ }).check()
  await visitor.evaluate(() => {
    for (const box of document.querySelectorAll("input[required]"))
      box.required = false
  })
  await agree.click()
  await visitor.waitForTimeout(2000)
  check(
    "하나만 동의한 것을 서버에 보내도 받지 않는다",
    asked === 1 &&
      !(await visitor.context().cookies()).some(
        (cookie) => cookie.name === "meetcha_privacy",
      ),
    `보낸 요청 ${asked}`,
  )
  await visitor.reload()
  await agreeToAll(visitor)
  await departureField(visitor).waitFor({ timeout: 20000 })
  await visitor.reload()
  await departureField(visitor).waitFor({ timeout: 20000 })
  check("한 번 동의하면 다시 묻지 않는다", (await agree.count()) === 0)
  await visitor.context().close()

  const traveler = await openAt(20)
  await startHere(traveler).waitFor({ timeout: 20000 })
  const offered = await traveler.getByText("여의도동").first().innerText()
  check(
    "위치를 허락하면 지금 있는 곳의 주소가 보인다 — 도로명 주소가 없는 곳은 지번 주소로",
    offered.includes("여의도동"),
    offered,
  )
  check(
    "「여기서 출발」을 누르기 전에는 출발 지점이 비어 있다",
    (await departureField(traveler).innerText()).includes("출발지 입력하기"),
  )
  if (before !== null) {
    check(
      "「여기서 출발」을 누르기 전에는 위치가 저장되지 않는다",
      (await countMeetings()) === before,
    )
  } else {
    console.log("건너뜀  누르기 전에 저장되지 않는지 (저장소 키가 없다)")
  }

  await startHere(traveler).click()
  check(
    "「여기서 출발」을 누르면 출발 지점이 그 주소로 채워진다",
    (await departureField(traveler).innerText()).includes("여의도동"),
  )

  await pickAddress(traveler, "여의도동", "세종대로 110")
  check(
    "현재 위치로 채운 뒤 주소 검색으로 출발 지점을 바꿀 수 있다",
    (await departureField(traveler).innerText()).includes("세종대로"),
    await departureField(traveler).innerText(),
  )

  // 다시 지금 있는 곳으로 — 출발 지점의 주소는 치지 않은 채로 간다
  await startHere(traveler).click()
  await pickAddress(traveler, "만날 곳 입력하기", "강남대로 396")

  // 개인정보 동의 스펙(docs/specs/privacy.md) — 화면을 연 뒤 동의가 사라졌으면 서버가 받지 않는다
  const beforeRefusal = await countMeetings()
  await traveler.context().clearCookies({ name: "meetcha_privacy" })
  await traveler.getByRole("button", { name: "경로 알아보기" }).click()
  const askAgain = traveler.getByRole("button", { name: /동의해요/ })
  const refused = await askAgain
    .waitFor({ timeout: 20000 })
    .then(() => true)
    .catch(() => false)
  check(
    "열어 둔 사이 동의가 사라졌으면 약속을 만들지 않고 다시 묻는다",
    refused && (await countMeetings()) === beforeRefusal,
  )
  await agreeToAll(traveler)
  await startHere(traveler).click()
  await pickAddress(traveler, "만날 곳 입력하기", "강남대로 396")

  await traveler.getByRole("button", { name: "경로 알아보기" }).click()
  await traveler.waitForURL(/\/m\/[^/]+\/route-choice/, { timeout: 40000 })
  meetingId = traveler.url().match(/\/m\/([^/]+)\//)[1]
  const routeCount = await traveler
    .locator("ul > li button[aria-pressed]")
    .count()
  check(
    "출발 지점의 주소를 치지 않고 경로 후보까지 간다",
    routeCount >= 1,
    `${routeCount}개`,
  )

  const saved = await readSaved(
    "participants",
    `meeting_id=eq.${meetingId}&seat=eq.0&select=departure`,
  )
  if (saved) {
    const departure = saved[0]?.departure
    check(
      "현재 위치로 채운 출발 지점에는 기기가 준 좌표가 저장된다",
      isNear(departure?.coordinates, PARK.longitude, PARK.latitude) &&
        departure?.label.includes("여의도동"),
      JSON.stringify(departure),
    )
  } else {
    console.log("건너뜀  저장된 좌표 확인 (저장소 키가 없다)")
  }

  const rough = await openAt(500)
  await startHere(rough).waitFor({ timeout: 20000 })
  check(
    "오차가 200m 를 넘으면 「위치가 정확하지 않을 수 있어요」가 같이 보인다",
    await rough.getByText("위치가 정확하지 않을 수 있어요").isVisible(),
  )

  const faraway = await openAt(5000)
  await faraway.waitForTimeout(4000)
  check(
    "오차가 1km 를 넘으면 「여기서 출발」이 보이지 않고 주소 검색은 남는다",
    !(await startHere(faraway).isVisible()) &&
      (await departureField(faraway).isVisible()),
  )
} catch (error) {
  stopped(error)
} finally {
  await browser.close()
  if (meetingId) await deleteMeeting(meetingId)
}

report()
