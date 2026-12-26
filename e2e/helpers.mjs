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
