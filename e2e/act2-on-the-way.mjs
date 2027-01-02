// 2막 스펙(docs/specs/act2-on-the-way.md)의 완료 조건을 실제 브라우저로 확인한다.
//
//   pnpm e2e:act2-on-the-way                                 배포 주소에서
//   E2E_BASE_URL=http://localhost:3000 pnpm e2e:act2-on-the-way   로컬에서
//
// 약속을 둘 만든다(끄고 끝나는 약속, 도착해서 끝나는 약속 — 한 약속에서 가는 중은 한 번뿐이다).
// 그래서 한 번 돌릴 때마다 경로 조회 하루 한도를 2회 쓴다 — 커밋마다 돌리지 않는다.
// 6단계(두 사람의 지도, 출발한 자리 가리기)까지 본다.
// 올리기 표(docs/specs/background-location.md)도 여기서 같이 본다 — 가는 중인 약속이 있어야 해서, 한도를 더 쓰지 않으려는 것이다.
// 리모컨은 로컬에만 있다 — 배포 주소에서는 그 조건들을 건너뛴다.
import { chromium } from "playwright-core"

import {
  BASE,
  check,
  checkPressedOnce,
  deleteMeeting,
  isNear,
  pickAddress,
  readSaved,
  roomAboveButton,
  report,
  stopped,
} from "./helpers.mjs"

const PRIZE = "저녁은 네가 사기"
const FIXED_PRIZES = ["카페 음료 사주기", "영화 티켓 반띵"]
const DAY_SECONDS = 60 * 60 * 24

/** 출발 지점(세종대로 110) 근처 */
const NEAR_START = { longitude: 126.9779, latitude: 37.5664 }
/** 출발한 자리에서 북쪽으로 200m 쯤 — 아직 가려지는 곳 */
const STILL_HIDDEN = { longitude: 126.9779, latitude: 37.5682 }
/** 만날 곳(강남대로 396)까지 가는 길의 가운데쯤 */
const HALFWAY = { longitude: 127.003, latitude: 37.532 }
/** 가운데를 지나 만날 곳에 더 가까운 곳. 화면 없이 올리기 표로만 올린다 */
const NEARER = { longitude: 127.015, latitude: 37.515 }

const browser = await chromium.launch({ channel: "chrome", headless: true })
/** 사람(화면)마다 기기 위치를 물은 횟수 */
const locationAsks = new Map()
/** 브라우저 하나에 사람 하나 — 쿠키가 섞이지 않게 따로 연다. */
async function openPerson({ at = null } = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: "ko-KR",
    ...(at
      ? { permissions: ["geolocation"], geolocation: { ...at, accuracy: 20 } }
      : {}),
  })
  // 이 브라우저의 화면이 기기 위치를 몇 번 물었는지 센다. 화면을 다시 열어도 이어서 센다.
  const asks = { count: 0 }
  await context.exposeFunction("__locationAsked", () => {
    asks.count += 1
  })
  await context.addInitScript(() => {
    const geolocation = navigator.geolocation
    if (!geolocation) return
    for (const method of ["watchPosition", "getCurrentPosition"]) {
      const original = geolocation[method].bind(geolocation)
      geolocation[method] = (...args) => {
        window.__locationAsked()
        return original(...args)
      }
    }
  })
  const page = await context.newPage()
  locationAsks.set(page, asks)
  return page
}

/**
 * 같은 브라우저(같은 자리)에서 앱 안인 척하는 화면을 연다 — 웹뷰가 심어 주는 것을 흉내 내고,
 * 웹이 앱에 보낸 말을 모은다. 앱 쪽이 그 말을 어떻게 하는지는 여기서 보지 않는다.
 */
async function openInApp(person, url) {
  const page = await person.context().newPage()
  const posted = []
  await page.exposeFunction("__toApp", (raw) => {
    posted.push(JSON.parse(raw))
  })
  await page.addInitScript(() => {
    window.ReactNativeWebView = {
      postMessage: (message) => window.__toApp(message),
    }
  })
  await page.goto(url)
  /** 앱이 웹에 말한다 */
  const say = (message) =>
    page.evaluate((detail) => {
      window.dispatchEvent(new CustomEvent("meetcha:native", { detail }))
    }, JSON.stringify(message))
  return { page, posted, say }
}

/** 가는 중 화면을 열어 두고 폰을 주머니에 넣는다 — 화면이 가려진다. */
async function openThenHide(person, url) {
  const page = await person.context().newPage()
  await page.goto(url)
  await page.getByRole("button", { name: "공유 끄기" }).waitFor()
  // 위치를 올리는 첫 한 번이 지나가게 둔다. 뒤의 변화를 그것이 알아채면 안 된다.
  await page.waitForTimeout(2000)
  const show = (state) =>
    page.evaluate((value) => {
      Object.defineProperty(document, "visibilityState", {
        value,
        configurable: true,
      })
      document.dispatchEvent(new Event("visibilitychange"))
    }, state)
  await show("hidden")
  return { page, comeBack: () => show("visible") }
}

/** 화면을 꺼 둔 사이 공유가 끝났다. 돌아오면 기다리지 않고 끝난 화면이 된다. */
async function checkComingBack(person, away, awayOffline) {
  const isOnTheWay = (page) => /\/on-the-way$/.test(page.url())
  const leaves = (page) =>
    page.waitForURL(/\/share$/, { timeout: 8000 }).then(
      () => true,
      () => false,
    )

  const stayedWhileHidden = isOnTheWay(away.page)
  await away.comeBack()
  check(
    "화면을 꺼 둔 사이 끝났으면, 돌아오자마자 지금 화면이 뜬다",
    stayedWhileHidden && (await leaves(away.page)),
  )

  const keepsScreen = async (page) => {
    await page.waitForTimeout(1500)
    return (
      isOnTheWay(page) &&
      (await page.getByRole("button", { name: "공유 끄기" }).count()) === 1
    )
  }
  await person.context().setOffline(true)
  await awayOffline.comeBack()
  const keptOffline = await keepsScreen(awayOffline.page)
  // 기기는 연결됐다고 하는데 통신은 안 된다 — 지하철, 로그인해야 하는 와이파이
  await awayOffline.page.route("**/*", (route) => route.abort())
  await person.context().setOffline(false)
  const keptUnreachable = await keepsScreen(awayOffline.page)
  await awayOffline.page.unroute("**/*")
  check(
    "인터넷이 끊겼거나 연결만 되고 통신이 안 되는 채 돌아오면 보던 화면이 그대로 있고, 통하면 지금 화면이 뜬다",
    keptOffline && keptUnreachable && (await leaves(awayOffline.page)),
    `${keptOffline} · ${keptUnreachable}`,
  )
  await away.page.close()
  await awayOffline.page.close()
}

/** 「항상 허용」 — 까닭을 먼저 알리고 묻는다. 기기의 창은 앱 쪽 일이라 답만 흉내 낸다. */
async function checkBackgroundPermission(inApp, at) {
  const { page, posted, say } = inApp
  const sent = (type) => posted.filter((each) => each.type === type).length
  const reason = page.getByText("폰을 주머니에 넣어도 돼요")
  const onlyWhileOn = page.getByText("화면을 켜 둔 동안만 친구에게 보여요")
  const permission = (value) =>
    say({ type: "backgroundPermission.state", permission: value })
  const reading = {
    type: "location.reading",
    reading: { kind: "fix", fix: { coordinates: at, accuracyMeters: 20 } },
  }

  const beforeFix = sent("backgroundPermission.check")
  await say(reading)
  await waitPosted(inApp, "backgroundPermission.check")
  await permission("askable")
  await reason.waitFor({ timeout: 5000 }).catch(() => {})
  check(
    "앱에서 출발하면 위치가 잡힌 뒤에, 「항상 허용」을 묻기 전에 까닭부터 알린다",
    beforeFix === 0 &&
      (await reason.isVisible()) &&
      sent("backgroundPermission.ask") === 0,
  )

  await page.getByRole("button", { name: "계속하기" }).click()
  await waitPosted(inApp, "backgroundPermission.ask")
  await permission("denied")
  await onlyWhileOn.waitFor({ timeout: 5000 }).catch(() => {})
  await page.getByRole("button", { name: "설정에서 바꾸기" }).click()
  const opened = await waitPosted(inApp, "backgroundPermission.openSettings")
  check(
    "「항상 허용」을 거절해도 가는 중 그대로고, 화면을 켜 둔 동안만 보인다는 안내와 설정으로 가는 길이 있다",
    sent("backgroundPermission.ask") === 1 &&
      (await onlyWhileOn.isVisible()) &&
      !(await reason.isVisible()) &&
      Boolean(opened) &&
      (await page.getByRole("button", { name: "공유 끄기" }).isVisible()),
  )

  await page.reload()
  await page.getByRole("button", { name: "공유 끄기" }).waitFor()
  await page.waitForTimeout(500)
  await say(reading)
  await page.waitForTimeout(500)
  await permission("askable")
  await onlyWhileOn.waitFor({ timeout: 5000 }).catch(() => {})
  check(
    "한 번 물었으면 앱을 다시 켜도 까닭을 되풀이해 띄우지 않는다",
    (await onlyWhileOn.isVisible()) && !(await reason.isVisible()),
  )

  await permission("granted")
  await onlyWhileOn.waitFor({ state: "hidden", timeout: 5000 }).catch(() => {})
  check(
    "설정에서 「항상 허용」으로 바꾸고 돌아오면 안내가 사라진다",
    !(await onlyWhileOn.isVisible()) && !(await reason.isVisible()),
  )
}

/** 앱이 그 종류의 말을 받을 때까지 기다린다. 끝내 안 오면 null. */
async function waitPosted({ page, posted }, type, timeoutMs = 15000) {
  const until = Date.now() + timeoutMs
  while (Date.now() < until) {
    const message = posted.find((each) => each.type === type)
    if (message) return message
    await page.waitForTimeout(200)
  }
  return null
}

/** 지도 스크립트를 막은 화면을 같은 브라우저(같은 자리)에서 하나 더 연다. */
async function openWithoutMap(person, url) {
  const page = await person.context().newPage()
  await page.route("**/dapi.kakao.com/**", (route) => route.abort())
  await page.goto(url)
  await page
    .locator('[data-map="failed"]')
    .waitFor({ timeout: 20000 })
    .catch(() => {})
  return page
}

/** 지도 위 표시가 적어 둔 좌표. 표시가 없으면 null. */
async function markAt(page, look) {
  const mark = page.locator(`[data-map-mark="${look}"]`)
  return (await mark.count())
    ? readAt(await mark.first().getAttribute("data-at"))
    : null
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

  await remote.goto(`${BASE}/dev-remote`)
  await remote.getByRole("button", { name: "도착 (가는 사람)" }).click()
  await remote.waitForURL(/\/m\/[^/]+\/on-the-way$/, { timeout: 30000 })
  const seededArrived = remote.url().match(/\/m\/([^/]+)\//)[1]
  check(
    "리모컨의 「도착」은 도착으로 끝낸 약속의 도착 화면으로 데려다준다",
    (await remote.locator('[data-live="arrived"]').count()) === 1 &&
      (await remote.getByText("걸린 시간").isVisible()),
  )
  await deleteMeeting(seededArrived)

  await remote.goto(`${BASE}/dev-remote`)
  await remote
    .getByRole("button", { name: "친구가 도착했어요 (받는 사람)" })
    .click()
  await remote.waitForURL(/\/m\/[^/]+$/, { timeout: 30000 })
  const seededFriendArrived = remote.url().match(/\/m\/([^/]+)$/)[1]
  check(
    "리모컨의 「친구가 도착했어요」는 받는 사람으로 들어가 도착 화면을 본다",
    (await remote.locator('[data-live="arrived"]').count()) === 1 &&
      (await remote.getByRole("button", { name: "뽑아서 갚기" }).isVisible()),
  )
  await deleteMeeting(seededFriendArrived)

  await context.close()
}

/** 이 사람이 가진 자리가 언제 끝나는가(초). 자리가 없으면 null. */
async function seatExpiry(page, meetingId) {
  const cookies = await page.context().cookies(`${BASE}/m/${meetingId}`)
  const seat = cookies.find((cookie) => cookie.name.endsWith(meetingId))
  return seat ? seat.expires : null
}

/** 가는 사람이 약속을 만들고 링크를 보낼 준비까지 마친다. 경로 조회를 1회 쓴다. */
async function prepareMeeting(traveler, made) {
  await traveler.goto(`${BASE}/address-search`)
  await pickAddress(traveler, "출발지 입력하기", "세종대로 110")
  await pickAddress(traveler, "만날 곳 입력하기", "강남대로 396")
  await traveler.getByRole("button", { name: "경로 알아보기" }).click()
  await traveler.waitForURL(/\/m\/[^/]+\/route-choice/, { timeout: 40000 })
  const meetingId = traveler.url().match(/\/m\/([^/]+)\//)[1]
  made.push(meetingId)

  await traveler.locator("ul > li button[aria-pressed]").first().click()
  await traveler.getByRole("button", { name: "이 길로 갈게요" }).click()
  await traveler.waitForURL(/route-result/, { timeout: 20000 })
  await traveler.getByRole("link", { name: "갚을 것 정하기" }).click()
  await traveler.waitForURL(/gacha-create$/, { timeout: 20000 })
  await traveler.getByLabel("캡슐에 넣을 조건").fill(PRIZE)
  await traveler.getByRole("button", { name: "캡슐에 넣기" }).click()
  await traveler.waitForURL(/message-choice/, { timeout: 30000 })
  const note = await traveler
    .locator("ul > li button[aria-pressed]")
    .first()
    .innerText()
  await traveler.getByRole("button", { name: note }).click()
  await traveler.getByRole("button", { name: "영수증에 적기" }).click()
  await traveler.waitForURL(/\/share$/, { timeout: 20000 })

  return { meetingId, note }
}

/** 서버에 남은 당일 진행 한 줄. 저장소 키가 없으면 null. */
async function savedLiveTrip(meetingId) {
  const rows = await readSaved(
    "live_trips",
    `meeting_id=eq.${meetingId}&select=location,located_at,location_received_at,origin,ended_at,end_reason`,
  )
  return rows ? (rows[0] ?? {}) : null
}

/** 이 사람의 자리 쿠키로 올리기 표를 달라고 한다. */
async function askTicket(person, meetingId) {
  const response = await person
    .context()
    .request.post(`${BASE}/m/${meetingId}/report-ticket`)
  const body = await response.json().catch(() => null)
  return { status: response.status(), ticket: body?.ticket ?? null }
}

/** 앱처럼 쿠키 없이 표만 내고 위치를 올린다. */
async function reportByTicket(meetingId, ticket, coordinates) {
  const response = await fetch(`${BASE}/m/${meetingId}/location`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(ticket ? { Authorization: `Bearer ${ticket}` } : {}),
    },
    body: JSON.stringify({
      coordinates,
      accuracyMeters: 20,
      measuredAt: new Date().toISOString(),
    }),
  })
  const body = await response.json().catch(() => null)
  return { status: response.status, phase: body?.phase ?? null }
}

/**
 * 올리기 표(docs/specs/background-location.md 1단계) — 가는 중인 약속에서 본다.
 * 마지막에 받은 표를 돌려준다. 끝난 뒤에 그 표로 다시 올려 본다.
 */
async function checkReportTicket({ traveler, receiver, outsider, meetingId }) {
  const forReceiver = await askTicket(receiver, meetingId)
  const forOutsider = await askTicket(outsider, meetingId)
  check(
    "가는 사람이 아닌 자리로는, 자리가 없이도 올리기 표를 받지 못한다",
    forReceiver.status === 403 &&
      forOutsider.status === 403 &&
      !forReceiver.ticket &&
      !forOutsider.ticket,
    `${forReceiver.status} · ${forOutsider.status}`,
  )

  const first = await askTicket(traveler, meetingId)
  const { ticket } = await askTicket(traveler, meetingId)
  const byOld = await reportByTicket(meetingId, first.ticket, NEARER)
  const byNone = await reportByTicket(meetingId, null, NEARER)
  const byForged = await reportByTicket(meetingId, `${ticket}x`, NEARER)
  check(
    "다시 받기 전의 옛 표, 고쳐 쓴 표, 표 없는 요청은 받지 않는다",
    Boolean(first.ticket) &&
      Boolean(ticket) &&
      [byOld, byNone, byForged].every(({ status }) => status === 401),
    [byOld, byNone, byForged].map(({ status }) => status).join(" · "),
  )

  const before = await remainingOn(receiver)
  const reported = await reportByTicket(meetingId, ticket, NEARER)
  const after = await waitRemaining(
    receiver,
    (meters) => before !== null && meters < before - 1000,
  )
  check(
    "올리기 표로 위치를 올리면 받는 쪽의 남은 거리가 준다",
    reported.status === 200 &&
      reported.phase === "onTheWay" &&
      before !== null &&
      after !== null &&
      after < before - 1000,
    `${before}m → ${after}m`,
  )

  await outsider.context().request.get(`${BASE}/m/${meetingId}/mine/${ticket}`)
  check(
    "올리기 표로는 자리에 앉지 못한다 — 내 링크에 넣어도 자리가 생기지 않는다",
    (await seatExpiry(outsider, meetingId)) === null,
  )
  return ticket
}

function hasNoLocation(saved) {
  return (
    saved.location === null &&
    saved.located_at === null &&
    saved.location_received_at === null &&
    saved.origin === null
  )
}

/**
 * 도착 — 뽑기 전에 출발해 만날 곳에 닿는다. 만날 곳의 좌표는 저장소에서 읽는다(주소가 가리키는 점은
 * 조회마다 조금씩 달라 100m 안을 어림으로 맞출 수 없다). 저장소 키가 없으면 건너뛴다.
 */
async function checkArrival(made, otherTicket) {
  if (!(await readSaved("live_trips", "select=meeting_id&limit=1"))) {
    console.log("건너뜀  도착 (저장소 키가 없어 만날 곳의 좌표를 모른다)")
    return
  }
  const traveler = await openPerson({ at: NEAR_START })
  const receiver = await openPerson()
  const { meetingId } = await prepareMeeting(traveler, made)
  const inviteUrl = `${BASE}/m/${meetingId}`

  const places = await readSaved(
    "proposals",
    `meeting_id=eq.${meetingId}&select=place`,
  )
  const spot = places?.[0]?.place?.coordinates
  if (!spot) throw new Error("만날 곳의 좌표를 저장소에서 읽지 못했다")

  // 받는 사람은 열어 보기만 하고 뽑지 않는다
  await receiver.goto(inviteUrl)
  await receiver.getByRole("button", { name: "뽑아서 갚기" }).waitFor({
    timeout: 15000,
  })

  await traveler.getByRole("button", { name: "지금 출발해요" }).click()
  await traveler.waitForURL(/\/on-the-way$/, { timeout: 20000 })
  await waitRemaining(receiver, (meters) => meters > 0)

  // 이 약속에도 표가 있어야 「표가 없어서」가 아니라 「다른 약속의 표라서」 막힌 것이 된다
  const own = await askTicket(traveler, meetingId)
  const byOther = await reportByTicket(meetingId, otherTicket, NEARER)
  check(
    "다른 약속의 올리기 표로는 이 약속의 위치를 올리지 못한다",
    Boolean(own.ticket) && Boolean(otherTicket) && byOther.status === 401,
    String(byOther.status),
  )

  // 만날 곳 근처이되 오차가 큰 값 — 도착이 아니다. 거리만 준다.
  await traveler.context().setGeolocation({ ...spot, accuracy: 500 })
  const roughNear = await waitRemaining(receiver, (meters) => meters < 100)
  check(
    "만날 곳 근처여도 위치 오차가 크면 도착 처리되지 않고 가는 중 그대로다",
    roughNear !== null &&
      roughNear < 100 &&
      (await receiver.getByText("오고 있어요").isVisible()) &&
      (await traveler.getByRole("button", { name: "공유 끄기" }).isVisible()),
    `${roughNear}m`,
  )

  // 만날 곳에 닿는다
  await traveler.context().setGeolocation({ ...spot, accuracy: 20 })
  const travelerArrived = traveler.locator('[data-live="arrived"]')
  const receiverArrived = receiver.locator('[data-live="arrived"]')
  await travelerArrived.waitFor({ timeout: 30000 }).catch(() => {})
  await receiverArrived.waitFor({ timeout: 30000 }).catch(() => {})
  const elapsedOn = async (page) =>
    (await page.locator("[data-elapsed-minutes]").count())
      ? Number(
          await page
            .locator("[data-elapsed-minutes]")
            .getAttribute("data-elapsed-minutes"),
        )
      : null
  const travelerElapsed = await elapsedOn(traveler)
  const receiverElapsed = await elapsedOn(receiver)
  check(
    "만날 곳 근처로 위치를 옮기면 두 화면이 도착 화면으로 바뀌고 걸린 시간이 뜬다 — 새로 고치지 않아도",
    (await traveler.getByText("도착했어요").isVisible()) &&
      (await receiver.getByText("도착했어요").isVisible()) &&
      travelerElapsed !== null &&
      travelerElapsed === receiverElapsed &&
      travelerElapsed < 5 &&
      /\/on-the-way$/.test(traveler.url()),
    `가는 사람 ${travelerElapsed}분 · 받는 사람 ${receiverElapsed}분`,
  )
  check(
    "뽑기 전에 출발해 도착하면 받는 사람의 도착 화면이 결과 대신 뽑기를 권한다",
    (await receiver.getByText("뽑아 볼까요?").isVisible()) &&
      (await receiver
        .getByRole("button", { name: "뽑아서 갚기" })
        .isVisible()) &&
      !(await receiver.locator("[data-drawn-prize]").isVisible()),
  )
  check(
    "가는 사람의 도착 화면은 아직 안 뽑혔다고 알린다",
    await traveler.getByText("친구가 아직 뽑지 않았어요").isVisible(),
  )
  check(
    "도착 화면에는 남은 거리도 끄기 버튼도 없다",
    (await remainingOn(traveler)) === null &&
      (await remainingOn(receiver)) === null &&
      !(await traveler.getByRole("button", { name: "공유 끄기" }).isVisible()),
  )

  check(
    "가는 사람의 도착 화면에는 시작 화면으로 가는 길이 있다",
    (await traveler.getByRole("link", { name: "처음으로" }).isVisible()) &&
      (await receiver.getByRole("link", { name: "처음으로" }).count()) === 0,
  )
  const arrivedSaved = await savedLiveTrip(meetingId)
  check(
    "도착한 뒤에는 서버에 위치가 남아 있지 않다 — 끝난 때와 어떻게 끝났는지만 남는다",
    hasNoLocation(arrivedSaved) &&
      arrivedSaved.end_reason === "arrived" &&
      Boolean(arrivedSaved.ended_at),
    JSON.stringify(arrivedSaved),
  )
  await traveler.context().setGeolocation({ ...HALFWAY, accuracy: 20 })
  await traveler.waitForTimeout(7000)
  check(
    "도착한 뒤에는 위치를 바꿔도 다시 올라가지 않는다",
    hasNoLocation(await savedLiveTrip(meetingId)) &&
      (await traveler.getByText("도착했어요").isVisible()),
  )

  const arrivedInApp = await openInApp(traveler, inviteUrl)
  const droppedAfterArrival = await waitPosted(
    arrivedInApp,
    "reportTicket.drop",
  )
  check(
    "도착하면 웹이 앱에 표를 지우라고 한다",
    droppedAfterArrival?.meetingId === meetingId,
  )
  await arrivedInApp.page.close()

  const travelerAgain = await traveler.context().newPage()
  await travelerAgain.goto(inviteUrl)
  check(
    "도착한 뒤 가는 사람이 링크를 열면 도착 화면으로 간다",
    /\/on-the-way$/.test(travelerAgain.url()) &&
      (await travelerAgain.getByText("도착했어요").isVisible()),
  )
  await travelerAgain.close()

  // 링크를 가진 또 한 사람이 도착 화면을 보고 있다
  const onlooker = await openPerson()
  await onlooker.goto(inviteUrl)
  await onlooker.getByRole("button", { name: "뽑아서 갚기" }).waitFor({
    timeout: 15000,
  })

  // 도착 화면에서 뽑는다 — 결과가 두 도착 화면에 뜬다
  await checkPressedOnce(
    receiver,
    receiver.getByRole("button", { name: "뽑아서 갚기" }),
    "뽑아서 갚기",
  )
  await receiver.locator("[data-drawn-prize]").waitFor({ timeout: 30000 })
  await onlooker
    .locator("[data-drawn-prize]")
    .waitFor({ timeout: 20000 })
    .catch(() => {})
  check(
    "도착한 뒤에 누가 뽑으면, 도착 화면을 보고 있던 다른 사람에게도 결과가 저절로 뜬다",
    (await onlooker.locator("[data-drawn-prize]").isVisible()) &&
      !(await onlooker
        .getByRole("button", { name: "뽑아서 갚기" })
        .isVisible()),
  )
  await onlooker.context().close()
  await receiver.goto(inviteUrl)
  const receiverResult = await receiver.locator("main").innerText()
  const drawn = [PRIZE, ...FIXED_PRIZES].find((prize) =>
    receiverResult.includes(prize),
  )
  await traveler
    .locator("[data-drawn-prize]")
    .waitFor({ timeout: 20000 })
    .catch(() => {})
  const travelerResult = await traveler.locator("main").innerText()
  check(
    "뽑은 뒤에는 두 도착 화면에 걸린 시간과 뽑기 결과가 뜬다 — 가는 사람 화면은 새로 고치지 않아도",
    Boolean(drawn) &&
      (await receiver.locator('[data-live="arrived"]').isVisible()) &&
      receiverResult.includes("갚을 것") &&
      receiverResult.includes("걸렸어요") &&
      travelerResult.includes("친구가 갚을 것") &&
      travelerResult.includes(drawn) &&
      travelerResult.includes("걸린 시간"),
    drawn,
  )
  const drawnInApp = await openInApp(traveler, `${inviteUrl}/on-the-way`)
  const droppedAfterDraw = await waitPosted(drawnInApp, "reportTicket.drop")
  check(
    "뽑은 뒤의 도착 화면도 앱에 표를 지우라고 한다",
    droppedAfterDraw?.meetingId === meetingId,
  )
  await drawnInApp.page.close()

  await traveler.context().close()
  await receiver.context().close()
}

/** 시험으로 만든 약속들. 끝나면 지운다. */
const made = []
try {
  const traveler = await openPerson({ at: NEAR_START })
  const receiver = await openPerson()
  const outsider = await openPerson()

  // 가는 사람이 약속을 만들고 준비를 마친다
  const prepared = await prepareMeeting(traveler, made)
  const { meetingId } = prepared
  const inviteUrl = `${BASE}/m/${meetingId}`

  // 받는 사람이 링크를 연다 — 문이 없다
  await receiver.goto(inviteUrl)
  const drawButton = receiver.getByRole("button", { name: "뽑아서 갚기" })
  await drawButton.waitFor({ timeout: 15000 })

  // 자리 기간 — 가는 사람의 자리로 본다. 받는 쪽은 뽑기 전에는 자리가 없다.
  const shareButton = traveler.getByRole("button", {
    name: "친구에게 영수증 보내기",
  })
  const firstExpiry = await seatExpiry(traveler, meetingId)
  const now = Date.now() / 1000
  check(
    "받은 자리는 90일 동안 유효하다",
    firstExpiry !== null &&
      firstExpiry > now + 89 * DAY_SECONDS &&
      firstExpiry < now + 91 * DAY_SECONDS,
    firstExpiry ? `${Math.round((firstExpiry - now) / DAY_SECONDS)}일` : "없음",
  )
  await traveler.waitForTimeout(2500)
  await traveler.reload()
  await shareButton.waitFor({ timeout: 15000 })
  const laterExpiry = await seatExpiry(traveler, meetingId)
  check(
    "약속을 다시 열면 자리가 그때부터 다시 90일이다",
    laterExpiry !== null && firstExpiry !== null && laterExpiry > firstExpiry,
    `${Math.round((laterExpiry - firstExpiry) * 10) / 10}초 늘었다`,
  )

  // 링크를 가진 다른 사람 — 뽑기 전
  await outsider.goto(inviteUrl)
  check(
    "링크를 가진 다른 사람도 아직 안 뽑힌 약속을 본다 — 여는 것만으로 자리는 생기지 않는다",
    (await outsider.getByRole("button", { name: "뽑아서 갚기" }).isVisible()) &&
      (await seatExpiry(outsider, meetingId)) === null &&
      (await seatExpiry(receiver, meetingId)) === null,
  )

  // 짧은 화면에 가장 긴 한마디 — 내리지 않아도, 끝까지 내려도 버튼이 영수증을 가리지 않는다
  const receiverSize = receiver.viewportSize()
  await receiver.setViewportSize({ width: 320, height: 600 })
  const room = await receiver.evaluate((longNote) => {
    const all = [...document.querySelectorAll("main p, main button")]
    const label = all.find((each) => each.textContent === "친구가 남긴 한마디")
    const button = all.find((each) => each.textContent.includes("뽑아서 갚기"))
    const note = label.nextElementSibling
    const before = note.textContent
    note.textContent = longNote
    const between = () =>
      button.getBoundingClientRect().top - note.getBoundingClientRect().bottom
    window.scrollTo(0, 0)
    const atTop = between()
    window.scrollTo(0, document.documentElement.scrollHeight)
    const atEnd = between()
    note.textContent = before
    return Math.min(atTop, atEnd)
  }, "가".repeat(50))
  check(
    "짧은 화면에서도 「뽑아서 갚기」가 가장 긴 한마디를 덮지 않는다",
    room >= 0,
    `사이 ${Math.round(room)}px`,
  )
  if (receiverSize) await receiver.setViewportSize(receiverSize)

  // 받는 사람이 뽑는다
  await drawButton.click({ force: true })
  await receiver.getByText("갚으면 돼요").waitFor({ timeout: 30000 })
  const receiverText = await receiver.locator("body").innerText()
  const drawn = [PRIZE, ...FIXED_PRIZES].find(
    (prize) =>
      receiverText.lastIndexOf(prize) > receiverText.indexOf("갚으면 돼요"),
  )

  // 자리가 없는 브라우저 — 뽑은 뒤
  await outsider.goto(inviteUrl)
  const shown = await outsider.locator("body").innerText()
  check(
    "뽑지 않은 사람도 뽑힌 약속의 결과를 본다",
    Boolean(drawn) && shown.includes("갚으면 돼요") && shown.includes(drawn),
    drawn,
  )
  check(
    "뽑힌 뒤에는 다시 뽑을 것이 없고, 보는 것으로 자리가 생기지 않는다 — 뽑은 사람만 자리를 가진다",
    (await outsider.getByRole("button", { name: "뽑아서 갚기" }).count()) ===
      0 &&
      (await seatExpiry(outsider, meetingId)) === null &&
      (await seatExpiry(receiver, meetingId)) !== null,
  )

  // 출발 — 가는 사람의 공유 화면에서
  await traveler.goto(inviteUrl)
  const departButton = traveler.getByRole("button", { name: "지금 출발해요" })
  await departButton.waitFor({ timeout: 15000 })
  check(
    "가는 사람이 출발을 누르기 전에는 받는 사람 화면에 「오고 있어요」가 없다",
    !(await receiver.getByText("오고 있어요").isVisible()),
  )
  // 짧은 화면에 두 줄짜리 결과 — 출발 버튼이 위의 글자 단추를 덮으면 잘못 눌러 출발한다
  const size = traveler.viewportSize()
  await traveler.setViewportSize({ width: 375, height: 600 })
  const gap = await traveler.evaluate((prize) => {
    document.querySelector("[data-drawn-prize]").textContent = prize
    const find = (selector, text) =>
      [...document.querySelectorAll(selector)].find(
        (each) => each.textContent.trim() === text,
      )
    return (
      find("button", "지금 출발해요").getBoundingClientRect().top -
      find("a", "처음으로").getBoundingClientRect().bottom
    )
  }, "가".repeat(30))
  check(
    "짧은 화면에서도 「지금 출발해요」가 「처음으로」를 덮지 않는다",
    gap >= 0,
    `사이 ${Math.round(gap)}px`,
  )
  if (size) await traveler.setViewportSize(size)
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
  const early = await askTicket(traveler, meetingId)
  check(
    "출발하지 않았으면 가는 사람도 올리기 표를 받지 못한다",
    early.status === 409 && !early.ticket,
    String(early.status),
  )

  let browserTicketAsks = 0
  traveler.on("request", (request) => {
    if (request.url().endsWith("/report-ticket")) browserTicketAsks += 1
  })
  await checkPressedOnce(traveler, departButton, "지금 출발해요")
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
  const stopRoom = await roomAboveButton(traveler, "공유 끄기", "[data-map]")
  check(
    "짧은 화면에서도 「공유 끄기」가 지도를 덮지 않는다",
    stopRoom >= 0,
    `사이 ${Math.round(stopRoom)}px`,
  )
  const receiverFar = await waitRemaining(receiver, (meters) => meters > 0)
  check(
    "가는 사람이 출발하면 받는 사람 화면에 남은 거리가 새로 고치지 않아도 뜬다",
    receiverFar !== null && Math.abs(receiverFar - travelerFar) < 50,
    `${receiverFar}m`,
  )

  // 지도 — 가는 사람은 내 위치와 만날 곳을 본다
  await traveler.locator('[data-map="ready"]').waitFor({ timeout: 20000 })
  await traveler
    .locator('[data-map-mark="dot"]')
    .waitFor({ timeout: 15000 })
    .catch(() => {})
  const travelerDot = await markAt(traveler, "dot")
  check(
    "가는 사람은 가는 중 화면의 지도에서 내 위치를 본다",
    travelerDot !== null &&
      isNear(travelerDot, NEAR_START.longitude, NEAR_START.latitude),
    JSON.stringify(travelerDot),
  )
  await traveler.getByRole("button", { name: "만날 곳", exact: true }).click()
  await traveler
    .locator('[data-map-mark="pin"]')
    .waitFor({ timeout: 15000 })
    .catch(() => {})
  const travelerPin = await markAt(traveler, "pin")
  check(
    "가는 사람이 「만날 곳」을 누르면 지도가 만날 곳을 비춘다",
    travelerPin !== null &&
      isNear(travelerPin, 127.028, 37.498) &&
      (await traveler
        .getByRole("button", { name: "만날 곳", exact: true })
        .getAttribute("aria-pressed")) === "true",
    JSON.stringify(travelerPin),
  )
  await traveler.getByRole("button", { name: "내 위치", exact: true }).click()

  // 가리기 — 출발한 자리에서 300m 안에서는 받는 사람에게 좌표가 나가지 않는다
  await receiver.locator('[data-map="ready"]').waitFor({ timeout: 20000 })
  await receiver
    .locator('[data-map-mark="pin"]')
    .waitFor({ timeout: 15000 })
    .catch(() => {})
  const receiverPin = await markAt(receiver, "pin")
  check(
    "받는 사람은 가는 중에 지도에서 만날 곳을 본다",
    receiverPin !== null && isNear(receiverPin, 127.028, 37.498),
    JSON.stringify(receiverPin),
  )
  const hiddenAtStart = await receiver.content()
  const hiddenResponse = await (
    await receiver.context().request.get(inviteUrl)
  ).text()
  check(
    "가는 사람이 출발한 자리에 있는 동안 받는 사람이 받는 응답에 좌표가 없고 점도 없다 — 거리만 있다",
    (await markAt(receiver, "dot")) === null &&
      !hiddenAtStart.includes(String(NEAR_START.latitude)) &&
      !hiddenAtStart.includes(String(NEAR_START.longitude)) &&
      !hiddenResponse.includes(String(NEAR_START.latitude)) &&
      !hiddenResponse.includes(String(NEAR_START.longitude)) &&
      hiddenResponse.includes("오고 있어요"),
  )
  await traveler.context().setGeolocation({ ...STILL_HIDDEN, accuracy: 20 })
  const receiverStillHidden = await waitRemaining(
    receiver,
    (meters) => receiverFar !== null && meters > receiverFar + 50,
  )
  const stillHiddenResponse = await (
    await receiver.context().request.get(inviteUrl)
  ).text()
  check(
    "출발한 자리에서 200m 움직이면 남은 거리는 바뀌지만 좌표는 여전히 나가지 않는다",
    receiverStillHidden !== null &&
      receiverFar !== null &&
      receiverStillHidden > receiverFar + 50 &&
      (await markAt(receiver, "dot")) === null &&
      !stillHiddenResponse.includes(String(STILL_HIDDEN.latitude)) &&
      !stillHiddenResponse.includes(String(NEAR_START.latitude)),
    `${receiverFar}m → ${receiverStillHidden}m`,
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

  // 300m 를 벗어났다 — 받는 사람의 지도에 점이 보인다
  await receiver
    .locator('[data-map-mark="dot"]')
    .waitFor({ timeout: 20000 })
    .catch(() => {})
  const receiverDot = await markAt(receiver, "dot")
  const shownResponse = await (
    await receiver.context().request.get(inviteUrl)
  ).text()
  check(
    "출발한 자리에서 300m 를 벗어나면 받는 사람의 지도에 가는 사람의 점이 보인다 — 새로 고치지 않아도",
    receiverDot !== null &&
      isNear(receiverDot, HALFWAY.longitude, HALFWAY.latitude) &&
      shownResponse.includes(String(HALFWAY.latitude)),
    JSON.stringify(receiverDot),
  )
  check(
    "점이 보이는 동안에도 출발한 자리는 받는 사람에게 나가지 않는다",
    !shownResponse.includes(String(NEAR_START.latitude)) &&
      !shownResponse.includes(String(NEAR_START.longitude)) &&
      !(await receiver.content()).includes(String(NEAR_START.latitude)),
  )
  check(
    "받는 사람의 화면은 기기 위치를 한 번도 묻지 않는다 — 위치 권한을 요구받지 않는다",
    locationAsks.get(receiver).count === 0 &&
      locationAsks.get(traveler).count > 0,
    `받는 사람 ${locationAsks.get(receiver).count}번 · 가는 사람 ${locationAsks.get(traveler).count}번`,
  )

  // 지도를 못 불러와도 남은 거리와 상태는 보인다
  const receiverNoMap = await openWithoutMap(receiver, inviteUrl)
  check(
    "받는 사람은 지도를 불러오지 못해도 「오고 있어요」와 남은 거리를 본다",
    (await receiverNoMap.locator('[data-map="failed"]').count()) === 1 &&
      (await receiverNoMap.getByText("오고 있어요").isVisible()) &&
      (await remainingOn(receiverNoMap)) !== null,
    `${await remainingOn(receiverNoMap)}m`,
  )
  await receiverNoMap.close()
  const travelerNoMap = await openWithoutMap(
    traveler,
    `${inviteUrl}/on-the-way`,
  )
  const noMapRemaining = await waitRemaining(
    travelerNoMap,
    (meters) => meters > 0,
    15000,
  )
  check(
    "가는 사람은 지도를 불러오지 못해도 남은 거리와 「공유 끄기」를 본다",
    (await travelerNoMap.locator('[data-map="failed"]').count()) === 1 &&
      noMapRemaining !== null &&
      (await travelerNoMap
        .getByRole("button", { name: "공유 끄기" })
        .isVisible()),
    `${noMapRemaining}m`,
  )
  await travelerNoMap.close()
  const outsiderDuring = await (await outsider.goto(inviteUrl)).text()
  check(
    "링크를 가진 다른 사람도 가는 중의 남은 거리를 본다",
    outsiderDuring.includes("data-remaining-meters"),
  )

  const travelerAgain = await traveler.context().newPage()
  await travelerAgain.goto(inviteUrl)
  check(
    "가는 중에 가는 사람이 링크를 열면 가는 중 화면으로 간다",
    /\/on-the-way$/.test(travelerAgain.url()),
  )
  await travelerAgain.close()

  // 앱 안이면 표가 앱으로 넘어간다. 브라우저는 표를 달라고 하지도 않는다.
  check(
    "브라우저에서 가는 중이면 올리기 표를 달라고 하지 않는다",
    browserTicketAsks === 0,
    `${browserTicketAsks}번`,
  )
  const inApp = await openInApp(traveler, `${inviteUrl}/on-the-way`)
  const handed = await waitPosted(inApp, "reportTicket.keep")
  const byHanded = await reportByTicket(meetingId, handed?.ticket, HALFWAY)
  check(
    "앱에서 가는 중 화면을 열면 웹이 표를 받아 앱에 넘기고, 그 표로 위치가 올라간다",
    handed?.meetingId === meetingId && byHanded.status === 200,
    String(byHanded.status),
  )
  await inApp.say({ type: "reportTicket.missing" })
  // 새 표가 올 때까지 기다린다. 그 전에 올리면 이미 막힌 옛 표로 올리게 된다.
  let handedAgain = null
  for (let tries = 0; tries < 50 && !handedAgain; tries += 1) {
    await traveler.waitForTimeout(200)
    handedAgain = inApp.posted.find(
      (message) =>
        message.type === "reportTicket.keep" &&
        message.ticket !== handed?.ticket,
    )
  }
  const byHandedAgain = await reportByTicket(
    meetingId,
    handedAgain?.ticket,
    HALFWAY,
  )
  check(
    "앱이 표가 없다고 하면 웹이 새 표를 받아 넘긴다",
    Boolean(handedAgain) && byHandedAgain.status === 200,
    String(byHandedAgain.status),
  )
  await checkBackgroundPermission(inApp, HALFWAY)
  check(
    "브라우저에서는 「항상 허용」에 대한 안내가 없다",
    !(await traveler.getByText("폰을 주머니에 넣어도 돼요").isVisible()) &&
      !(await traveler.getByText("화면을 켜 둔 동안만").isVisible()),
  )
  await inApp.page.close()

  const ticket = await checkReportTicket({
    traveler,
    receiver,
    outsider,
    meetingId,
  })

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
  const away = await openThenHide(traveler, `${inviteUrl}/on-the-way`)
  const awayOffline = await openThenHide(traveler, `${inviteUrl}/on-the-way`)
  await traveler.getByRole("button", { name: "공유 끄기" }).click()
  await checkPressedOnce(
    traveler,
    traveler.getByRole("button", { name: "끄기", exact: true }),
    "끄기",
  )
  await traveler.waitForURL(/\/share$/, { timeout: 20000 })
  check(
    "확인을 받은 뒤에 끝나고, 끝난 약속에는 출발 버튼이 다시 나오지 않는다",
    (await traveler.getByText("공유가 끝났어요").isVisible()) &&
      !(await departButton.isVisible()),
  )
  await traveler.getByRole("link", { name: "처음으로" }).click()
  await traveler.waitForURL(new URL("/", BASE).href, { timeout: 10000 })
  check(
    "공유 화면에서 「처음으로」를 누르면 시작 화면으로 간다",
    new URL(traveler.url()).pathname === "/",
  )
  await checkComingBack(traveler, away, awayOffline)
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
  const stoppedInApp = await openInApp(traveler, `${inviteUrl}/share`)
  const droppedAfterStop = await waitPosted(stoppedInApp, "reportTicket.drop")
  check(
    "공유를 끄면 웹이 앱에 표를 지우라고 한다",
    droppedAfterStop?.meetingId === meetingId,
  )
  await stoppedInApp.page.close()
  const late = await reportByTicket(meetingId, ticket, NEARER)
  const again = await askTicket(traveler, meetingId)
  check(
    "끝난 뒤에 올리기 표로 올리면 끝났다고 답하고, 새 표도 주지 않는다",
    late.status === 200 && late.phase === "ended" && again.status === 409,
    `${late.phase} · ${again.status}`,
  )
  const stoppedSaved = await savedLiveTrip(meetingId)
  if (stoppedSaved) {
    check(
      "끈 뒤에는 서버에 위치가 남아 있지 않다 — 출발한 자리도 지워진다",
      hasNoLocation(stoppedSaved) && stoppedSaved.end_reason === "stopped",
      JSON.stringify(stoppedSaved),
    )
    await traveler.goto(`${inviteUrl}/on-the-way`)
    await traveler.context().setGeolocation({ ...NEAR_START, accuracy: 20 })
    await traveler.waitForTimeout(7000)
    check(
      "끈 뒤에는 위치를 바꿔도 다시 올라가지 않는다",
      hasNoLocation(await savedLiveTrip(meetingId)),
    )
  } else {
    console.log("건너뜀  끈 뒤 서버에 남은 것 확인 (저장소 키가 없다)")
  }
  const outsiderAfter = await (await outsider.goto(inviteUrl)).text()
  check(
    "끈 뒤에는 링크를 가진 다른 사람에게도 거리가 가지 않는다",
    !outsiderAfter.includes("data-remaining-meters") &&
      !outsiderAfter.includes(String(HALFWAY.latitude)),
  )

  await checkArrival(made, ticket)
  await checkRemote()
} catch (error) {
  stopped(error)
} finally {
  for (const meetingId of made) await deleteMeeting(meetingId)
  await browser.close()
  report()
}
