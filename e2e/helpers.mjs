// 흐름 테스트들이 같이 쓰는 것. 스펙 하나에 스크립트 하나고, 여기에는 스펙을 모르는 도구만 둔다.

export const BASE = process.env.E2E_BASE_URL ?? "https://meet-cha.vercel.app"

const failures = []
export function check(policy, passed, detail = "") {
  if (!passed) failures.push(policy)
  console.log(
    `${passed ? "통과" : "실패"}  ${policy}${detail ? `  (${detail})` : ""}`,
  )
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
