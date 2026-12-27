// 2막 스펙(docs/specs/act2-on-the-way.md)의 완료 조건을 실제 브라우저로 확인한다.
//
//   pnpm e2e:act2-on-the-way                                 배포 주소에서
//   E2E_BASE_URL=http://localhost:3000 pnpm e2e:act2-on-the-way   로컬에서
//
// 한 번 돌릴 때마다 경로 조회 하루 한도를 1회 쓴다 — 커밋마다 돌리지 않는다.
// 지금은 4단계(위치를 올리고 남은 거리를 양쪽에 보인다)까지 본다. 단계가 끝날 때마다 조건을 더한다.
// 리모컨은 로컬에만 있다 — 배포 주소에서는 그 조건들을 건너뛴다.
import { chromium } from "playwright-core"

import {
  BASE,
  check,
  deleteMeeting,
  isNear,
  pickAddress,
  readSaved,
  report,
  stopped,
} from "./helpers.mjs"

const PRIZE = "저녁은 네가 사기"
const FIXED_PRIZES = ["카페 음료 사주기", "영화 티켓 반띵"]
const DAY_SECONDS = 60 * 60 * 24

/** 출발 지점(세종대로 110) 근처 */
const NEAR_START = { longitude: 126.9779, latitude: 37.5664 }
/** 만날 곳(강남대로 396)까지 가는 길의 가운데쯤 */
const HALFWAY = { longitude: 127.003, latitude: 37.532 }

const browser = await chromium.launch({ channel: "chrome", headless: true })
/** 브라우저 하나에 사람 하나 — 쿠키가 섞이지 않게 따로 연다. */
async function openPerson({ at = null } = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: "ko-KR",
    ...(at
      ? { permissions: ["geolocation"], geolocation: { ...at, accuracy: 20 } }
      : {}),
  })
  return context.newPage()
}

/** 화면에 적힌 남은 거리(m). 안 보이면 null. */
async function remainingOn(page) {
  const shown = page.locator("[data-remaining-meters]")
  if ((await shown.count()) === 0) return null
  return Number(await shown.first().getAttribute("data-remaining-meters"))
}

/** 남은 거리가 조건에 맞을 때까지 기다렸다가 돌려준다. 끝내 안 맞으면 마지막으로 본 값. */
async function waitRemaining(page, matches, timeoutMs = 40000) {
  const until = Date.now() + timeoutMs
  let seen = await remainingOn(page)
  while (!(seen !== null && matches(seen)) && Date.now() < until) {
    await page.waitForTimeout(1000)
    seen = await remainingOn(page)
  }
  return seen
}

/** 표시나 리모컨이 적어 둔 「경도,위도」를 읽는다. 없으면 null. */
function readAt(text) {
  if (!text) return null
  const [longitude, latitude] = text.split(",").map(Number)
  return { longitude, latitude }
}

/** 두 좌표 사이가 동서로 몇 m, 남북으로 몇 m 인가(어림). */
function gapMeters(from, to) {
  const perLatitude = 111195
  const perLongitude = perLatitude * Math.cos((from.latitude * Math.PI) / 180)
  return {
    east: (to.longitude - from.longitude) * perLongitude,
    north: (to.latitude - from.latitude) * perLatitude,
  }
}

/** 리모컨의 가짜 위치와 2막 바로 가기. 리모컨이 없는 곳(배포 주소)에서는 건너뛴다. */
async function checkRemote() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: "ko-KR",
  })
  const remote = await context.newPage()
  const opened = await remote.goto(`${BASE}/dev-remote`)
  const status = remote.locator("[data-fake-location]")
  if (opened.status() === 404 || (await status.count()) === 0) {
    console.log(
      "건너뜀  리모컨의 가짜 위치 (리모컨이 꺼져 있거나 가짜 위치를 쓰게 빌드하지 않았다)",
    )
    return
  }
  const fakeAt = async () =>
    readAt(await status.getAttribute("data-fake-location"))

  // 위치 권한을 주지 않은 브라우저다. 가짜 위치가 없으면 점이 없다.
  const screen = await context.newPage()
  await screen.goto(`${BASE}/address-search`)
  const dot = screen.locator('[data-map-mark="dot"]')
  const dotAt = async () => readAt(await dot.getAttribute("data-at"))
  await screen.locator('[data-map="ready"]').waitFor({ timeout: 20000 })

  await remote.getByRole("button", { name: "여기에 서기" }).click()
  await remote.waitForFunction(
    () =>
      document
        .querySelector("[data-fake-location]")
        ?.getAttribute("data-fake-location") !== "",
    null,
    { timeout: 15000 },
  )
  const stood = await fakeAt()
  await dot.waitFor({ timeout: 15000 }).catch(() => {})
  const first = (await dot.count()) ? await dotAt() : null
  const firstGap = first && gapMeters(stood, first)
  check(
    "리모컨에서 설 곳을 정하면 위치를 쓰는 화면이 그 위치를 받는다 — 다시 열지 않아도, 위치 권한 없이도",
    Boolean(firstGap) &&
      Math.abs(firstGap.east) < 1 &&
      Math.abs(firstGap.north) < 1,
    JSON.stringify(first),
  )

  await remote.getByRole("button", { name: "동 200m" }).click()
  await screen
    .waitForFunction(
      (before) =>
        document
          .querySelector('[data-map-mark="dot"]')
          ?.getAttribute("data-at") !== before,
      first ? `${first.longitude},${first.latitude}` : "",
      { timeout: 15000 },
    )
    .catch(() => {})
  const moved = (await dot.count()) ? await dotAt() : null
  const movedGap = first && moved && gapMeters(first, moved)
  check(
    "리모컨에서 동쪽으로 200m 옮기면 화면의 점이 그만큼 옮겨 간다",
    Boolean(movedGap) &&
      Math.abs(movedGap.east - 200) < 2 &&
      Math.abs(movedGap.north) < 1,
    movedGap ? `동 ${Math.round(movedGap.east)}m` : "점 없음",
  )
  await screen.close()

  // 2막 바로 가기
  await remote.getByRole("button", { name: "가는 중 (가는 사람)" }).click()
  await remote.waitForURL(/\/m\/[^/]+\/on-the-way$/, { timeout: 30000 })
  const seededTraveler = remote.url().match(/\/m\/([^/]+)\//)[1]
  check(
    "리모컨의 「가는 중」은 출발까지 누른 약속의 가는 중 화면으로 데려다준다",
    await remote.getByRole("button", { name: "공유 끄기" }).isVisible(),
  )
  await deleteMeeting(seededTraveler)

  await remote.goto(`${BASE}/dev-remote`)
  await remote.getByRole("button", { name: "오고 있어요 (받는 사람)" }).click()
  await remote.waitForURL(/\/m\/[^/]+$/, { timeout: 30000 })
  const seededReceiver = remote.url().match(/\/m\/([^/]+)$/)[1]
  check(
    "리모컨의 「오고 있어요」는 받는 사람으로 들어가 오고 있다는 것을 본다",
    await remote.getByText("오고 있어요").isVisible(),
  )
  await deleteMeeting(seededReceiver)

  await context.close()
}

/** 이 사람이 가진 자리가 언제 끝나는가(초). 자리가 없으면 null. */
async function seatExpiry(page, meetingId) {
  const cookies = await page.context().cookies(`${BASE}/m/${meetingId}`)
  const seat = cookies.find((cookie) => cookie.name.endsWith(meetingId))
  return seat ? seat.expires : null
}

let meetingId = null
try {
  const traveler = await openPerson({ at: NEAR_START })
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

  // 출발 — 가는 사람의 공유 화면에서
  await traveler.goto(inviteUrl)
  const departButton = traveler.getByRole("button", { name: "지금 출발해요" })
  await departButton.waitFor({ timeout: 15000 })
  check(
    "가는 사람이 출발을 누르기 전에는 받는 사람 화면에 「오고 있어요」가 없다",
    !(await receiver.getByText("오고 있어요").isVisible()),
  )
  // 출발 전 — 위치를 바꿔도 서버로 가지 않는다
  await traveler.context().setGeolocation({ ...HALFWAY, accuracy: 20 })
  await traveler.waitForTimeout(3000)
  const beforeDeparture = await readSaved(
    "live_trips",
    `meeting_id=eq.${meetingId}&select=meeting_id`,
  )
  if (beforeDeparture) {
    check(
      "출발을 누르기 전에는 위치를 바꿔도 서버에 아무것도 남지 않는다",
      beforeDeparture.length === 0,
      `${beforeDeparture.length}줄`,
    )
  } else {
    console.log("건너뜀  출발 전 서버에 남은 것 확인 (저장소 키가 없다)")
  }
  await traveler.context().setGeolocation({ ...NEAR_START, accuracy: 20 })

  await departButton.click()
  await traveler.waitForURL(/\/on-the-way$/, { timeout: 20000 })
  check(
    "출발을 누르면 가는 사람은 가는 중 화면으로 간다",
    await traveler.getByRole("button", { name: "공유 끄기" }).isVisible(),
  )
  await receiver
    .getByText("오고 있어요")
    .waitFor({ timeout: 20000 })
    .catch(() => {})
  check(
    "출발을 누르면 받는 사람 화면에 새로 고치지 않아도 「오고 있어요」가 뜬다",
    await receiver.getByText("오고 있어요").isVisible(),
  )

  // 남은 거리 — 가는 사람은 기기에서, 받는 사람은 서버가 준 값으로
  const travelerFar = await waitRemaining(traveler, (meters) => meters > 0)
  check(
    "가는 사람은 가는 중 화면에서 만날 곳까지 남은 거리를 본다",
    travelerFar !== null && travelerFar > 7000 && travelerFar < 10000,
    `${travelerFar}m`,
  )
  const receiverFar = await waitRemaining(receiver, (meters) => meters > 0)
  check(
    "가는 사람이 출발하면 받는 사람 화면에 남은 거리가 새로 고치지 않아도 뜬다",
    receiverFar !== null && Math.abs(receiverFar - travelerFar) < 50,
    `${receiverFar}m`,
  )

  await traveler.context().setGeolocation({ ...HALFWAY, accuracy: 20 })
  const receiverNear = await waitRemaining(
    receiver,
    (meters) => receiverFar !== null && meters < receiverFar - 1000,
  )
  const travelerNear = await remainingOn(traveler)
  check(
    "가는 사람이 위치를 바꾸면, 받는 사람 화면의 남은 거리가 새로 고치지 않아도 준다",
    receiverFar !== null &&
      receiverNear !== null &&
      receiverNear < receiverFar - 1000 &&
      Math.abs(receiverNear - travelerNear) < 50,
    `${receiverFar}m → ${receiverNear}m`,
  )

  const tracked = await readSaved(
    "live_trips",
    `meeting_id=eq.${meetingId}&select=location,origin`,
  )
  if (tracked) {
    check(
      "서버에는 가장 최근 위치 하나만 있고, 출발한 자리는 처음 올라온 위치 그대로다",
      tracked.length === 1 &&
        isNear(tracked[0].location, HALFWAY.longitude, HALFWAY.latitude) &&
        Math.abs(tracked[0].origin?.latitude - NEAR_START.latitude) < 0.0005,
      JSON.stringify(tracked[0]),
    )
  } else {
    console.log("건너뜀  서버에 남은 위치 확인 (저장소 키가 없다)")
  }

  const receiverSent = await receiver.content()
  check(
    "받는 사람이 받는 화면에 가는 사람의 좌표가 없다 — 거리만 있다",
    !receiverSent.includes(String(HALFWAY.longitude)) &&
      !receiverSent.includes(String(HALFWAY.latitude)) &&
      !receiverSent.includes(String(NEAR_START.latitude)),
  )
  const outsiderDuring = await (await outsider.goto(inviteUrl)).text()
  check(
    "자리가 없는 브라우저는 가는 중의 거리와 좌표를 받지 못한다",
    !outsiderDuring.includes("남은 거리") &&
      !outsiderDuring.includes("data-remaining-meters") &&
      !outsiderDuring.includes(String(HALFWAY.longitude)),
  )

  const travelerAgain = await traveler.context().newPage()
  await travelerAgain.goto(inviteUrl)
  check(
    "가는 중에 가는 사람이 링크를 열면 가는 중 화면으로 간다",
    /\/on-the-way$/.test(travelerAgain.url()),
  )
  await travelerAgain.close()

  // 끄기 — 확인을 받는다
  await traveler.getByRole("button", { name: "공유 끄기" }).click()
  await traveler.getByText("공유를 끌까요?").waitFor({ timeout: 5000 })
  await traveler.getByRole("button", { name: "계속 공유하기" }).click()
  await traveler.waitForTimeout(1000)
  check(
    "「공유 끄기」를 눌러도 확인에서 물리면 가는 중 그대로다",
    /\/on-the-way$/.test(traveler.url()) &&
      !(await traveler.getByText("공유를 끌까요?").isVisible()),
  )
  await traveler.getByRole("button", { name: "공유 끄기" }).click()
  await traveler.getByRole("button", { name: "끄기", exact: true }).click()
  await traveler.waitForURL(/\/share$/, { timeout: 20000 })
  check(
    "확인을 받은 뒤에 끝나고, 끝난 약속에는 출발 버튼이 다시 나오지 않는다",
    (await traveler.getByText("공유가 끝났어요").isVisible()) &&
      !(await departButton.isVisible()),
  )
  await traveler.goto(`${inviteUrl}/on-the-way`)
  check(
    "끝난 뒤에는 가는 중 화면에 들어가지 못한다",
    /\/share$/.test(traveler.url()),
  )
  await receiver
    .getByText("공유가 끝났어요")
    .waitFor({ timeout: 20000 })
    .catch(() => {})
  check(
    "가는 사람이 끄면 받는 사람 화면이 「공유가 끝났어요」로 바뀐다",
    (await receiver.getByText("공유가 끝났어요").isVisible()) &&
      !(await receiver.getByText("오고 있어요").isVisible()),
  )
  const outsiderAfter = await (await outsider.goto(inviteUrl)).text()
  check(
    "자리가 없는 브라우저가 받는 응답에는 가는 중의 흔적이 없다",
    !outsiderAfter.includes("공유가 끝났어요") &&
      !outsiderAfter.includes("오고 있어요"),
  )

  await checkRemote()
} catch (error) {
  stopped(error)
} finally {
  if (meetingId) await deleteMeeting(meetingId)
  await browser.close()
  report()
}
