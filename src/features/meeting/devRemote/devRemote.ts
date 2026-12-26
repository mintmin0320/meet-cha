import "server-only"

import { cookies } from "next/headers"

/**
 * 리모컨 — 로컬에서만 쓰는 조작판. 더미 약속을 만들어 원하는 화면으로 바로 간다.
 *
 * **`DEV_REMOTE=1` 일 때만 켜진다.** 서버만 읽는 값이고 배포 환경에는 넣지 않는다 —
 * 꺼져 있으면 리모컨 화면도 리모컨의 서버 액션도 없는 것처럼 404 를 낸다.
 */
export function isDevRemoteOn(): boolean {
  return process.env.DEV_REMOTE === "1"
}

const SEEDED_COOKIE = "meetcha_dev_seeded"
const SEEDED_MAX = 30

/** 리모컨이 이 브라우저에서 만든 더미 약속의 번호. 지울 때 이것만 지운다 — 진짜 약속은 건드리지 않는다. */
export async function readSeeded(): Promise<string[]> {
  const store = await cookies()
  const value = store.get(SEEDED_COOKIE)?.value ?? ""
  return value.split(",").filter((id) => /^[\w-]+$/.test(id))
}

export async function writeSeeded(ids: string[]): Promise<void> {
  const store = await cookies()
  store.set({
    name: SEEDED_COOKIE,
    value: ids.slice(-SEEDED_MAX).join(","),
    httpOnly: true,
    sameSite: "lax",
    path: "/dev-remote",
    maxAge: 60 * 60 * 24 * 30,
  })
}
