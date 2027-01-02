// 흐름 테스트들이 같이 쓰는 것. 스펙 하나에 스크립트 하나고, 여기에는 스펙을 모르는 도구만 둔다.

export const BASE = process.env.E2E_BASE_URL ?? "https://meet-cha.vercel.app"

const failures = []
export function check(policy, passed, detail = "") {
  if (!passed) failures.push(policy)
  console.log(
    `${passed ? "통과" : "실패"}  ${policy}${detail ? `  (${detail})` : ""}`,
  )
}

const AGREE = "만 14세 이상이고 동의해요"

/** 동의 화면에서 둘 다 표시하고 넘어간다. */
export async function agreeToAll(page) {
  for (const box of await page.getByRole("checkbox").all()) await box.check()
  await page.getByRole("button", { name: AGREE }).click()
}

/** 시작 화면을 연다. 동의하지 않은 브라우저면 동의하고 들어간다. */
export async function openStart(page) {
  await page.goto(`${BASE}/address-search`)
  const agree = page.getByRole("button", { name: AGREE })
  const form = page.getByRole("button", { name: "경로 알아보기" })
  await agree.or(form).first().waitFor({ timeout: 20000 })
  if (await agree.isVisible()) await agreeToAll(page)
  await form.waitFor({ timeout: 20000 })
}

/** 주소 검색 창은 페이지 안의 다른 출처 프레임이다. 입력 칸이 뜰 때까지 프레임을 뒤진다. */
export async function pickAddress(page, fieldText, query) {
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

  // 여럿을 같이 돌리면 드물게 고른 것이 먹지 않고 창이 남는다(원인 모름). 숨기지 않고 알린 뒤 한 번 더 누른다.
  // 창이 닫히면 그 안의 틀이 통째로 사라진다.
  const closed = async () => {
    for (let tries = 0; tries < 50 && !frame.isDetached(); tries += 1)
      await page.waitForTimeout(100)
    return frame.isDetached()
  }
  if (!(await closed())) {
    console.log(`알림  주소 창이 안 닫혀 한 번 더 눌렀다 (${query})`)
    await firstResult.click({ timeout: 5000 })
    if (!(await closed())) throw new Error("주소를 골라도 창이 닫히지 않는다")
  }
  await page.waitForTimeout(800)
}

/** 저장된 약속을 직접 읽는다. 저장소 키가 없으면 null — 그 확인은 건너뛴다. */
export async function readSaved(table, query) {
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
export function isNear(coordinates, longitude, latitude) {
  return (
    Math.abs(coordinates?.longitude - longitude) < 0.01 &&
    Math.abs(coordinates?.latitude - latitude) < 0.01
  )
}

const WAITING_MARK = "waiting-shown:"
const SUBMIT_MARK = "form-submitted"

/** 폼이 보낸 서버 액션인가. 위치 올리기도 서버 액션이지만 폼이 아니라 섞이지 않는다. */
function isFormAction(request) {
  const headers = request.headers()
  return (
    "next-action" in headers &&
    (headers["content-type"] ?? "").startsWith("multipart/form-data")
  )
}

/**
 * 서버의 답을 붙잡아 둔 채 누르고 또 누른다. 기다리는 표시가 0.3초 안에 뜨는지,
 * 요청이 한 번만 가는지를 본다. 확인이 끝나면 붙잡은 답을 놓아준다.
 * `isRequest` 는 이 버튼이 보내는 요청인지 가린다 — 안 주면 폼이 보낸 서버 액션이다.
 */
export async function checkPressedOnce(
  page,
  button,
  name,
  isRequest = isFormAction,
) {
  let sent = 0
  let shownAfter = null
  let submitted = 0
  const listen = (message) => {
    if (message.text().startsWith(WAITING_MARK))
      shownAfter = Number(message.text().slice(WAITING_MARK.length))
    if (message.text() === SUBMIT_MARK) submitted += 1
  }
  page.on("console", listen)
  let release
  const released = new Promise((resolve) => (release = resolve))
  const hold = async (route) => {
    const request = route.request()
    // 누르기 전에 미리 받아 두는 요청은 세지 않는다.
    if (!("next-router-prefetch" in request.headers()) && isRequest(request)) {
      sent += 1
      await released
    }
    await route.continue().catch(() => {})
  }
  await page.route("**/m/**", hold)
  try {
    await button.waitFor()
    const box = await button.boundingBox()
    const press = () =>
      page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)

    // 페이지를 통째로 옮기는 동안에는 밖에서 화면을 물을 수 없다. 안에서 재어 알리게 한다.
    await page.evaluate(
      ([waitingMark, submitMark]) => {
        // 화면을 옮겨도 문서는 그대로라, 앞선 확인이 달아 둔 것을 걷지 않으면 겹쳐 센다.
        window.stopPressWatch?.abort()
        window.stopPressWatch = new AbortController()
        const { signal } = window.stopPressWatch
        let pressedAt = null
        const tell = () => {
          if (pressedAt === null || !document.querySelector("[data-waiting]"))
            return
          observer.disconnect()
          console.debug(
            `${waitingMark}${Math.round(performance.now() - pressedAt)}`,
          )
        }
        const observer = new MutationObserver(tell)
        observer.observe(document.body, { childList: true, subtree: true })
        document.addEventListener(
          "click",
          () => (pressedAt ??= performance.now()),
          { capture: true, signal },
        )
        // 첫 답이 화면을 옮기면 밀린 요청은 버려져 요청 수로는 안 보인다. 폼이 제출된 횟수를 따로 센다.
        document.addEventListener("submit", () => console.debug(submitMark), {
          capture: true,
          signal,
        })
      },
      [WAITING_MARK, SUBMIT_MARK],
    )

    await press()
    await press()
    await press()
    await page.waitForTimeout(500)
    // 서버 액션은 앞의 것이 끝나야 다음이 나간다. 놓아준 뒤에도 더 가는 것이 없는지 센다.
    release()
    await page.waitForTimeout(2000)
    check(
      `「${name}」을 누르면 0.3초 안에 기다리는 표시가 보이고, 다시 눌러도 요청은 한 번만 간다`,
      shownAfter !== null && shownAfter <= 300 && sent === 1 && submitted <= 1,
      `표시: ${shownAfter === null ? "없음" : `${shownAfter}ms`}, 요청: ${sent}번, 제출: ${submitted}번`,
    )
  } finally {
    release()
    page.off("console", listen)
    await page.unroute("**/m/**", hold)
  }
}

export async function deleteMeeting(meetingId) {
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

export function stopped(error) {
  failures.push(`도중에 멈췄다: ${error.message}`)
  console.log(`멈춤  ${error.message}`)
}

/** 끝에 한 번 부른다. 실패가 있으면 종료 코드로 알린다. */
export function report() {
  if (failures.length > 0) {
    console.log(`\n실패 ${failures.length}건`)
    process.exitCode = 1
  } else {
    console.log("\n모두 통과")
  }
}

/**
 * 320×600 화면에서 버튼과 그 위의 글 사이가 얼마나 남는지(px). 덮으면 음수다.
 * `text` 를 주면 잠깐 그 글로 바꿔 재고 되돌린다.
 */
export async function roomAboveButton(page, buttonText, above, text) {
  const size = page.viewportSize()
  await page.setViewportSize({ width: 320, height: 600 })
  await page.waitForTimeout(300)
  const room = await page.evaluate(
    ([buttonText, above, text]) => {
      const button = [...document.querySelectorAll("button")].find(
        (each) => each.textContent.trim() === buttonText,
      )
      const targets = [...document.querySelectorAll(above)]
      const before = targets.map((each) => each.textContent)
      if (text) for (const each of targets) each.textContent = text
      const lowest = Math.max(
        ...targets.map((each) => each.getBoundingClientRect().bottom),
      )
      const gap = button.getBoundingClientRect().top - lowest
      if (text)
        targets.forEach((each, index) => (each.textContent = before[index]))
      return gap
    },
    [buttonText, above, text],
  )
  if (size) await page.setViewportSize(size)
  return room
}
