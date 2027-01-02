import "server-only"

import { refresh } from "next/cache"
import { cookies } from "next/headers"

import { PRIVACY_VERSION } from "./privacyVersion"

/**
 * 개인정보 수집·이용 동의. 로그인이 없어 브라우저마다 받고, 동의한 방침의 날짜를 쿠키에 적는다.
 * 방침이 바뀌어 날짜가 달라지면 다시 묻는다.
 */
const CONSENT_COOKIE = "meetcha_privacy"
const CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 365

export const consentMissingError = "개인정보 수집·이용에 먼저 동의해 주세요."

export async function hasPrivacyConsent(): Promise<boolean> {
  const store = await cookies()
  return store.get(CONSENT_COOKIE)?.value === PRIVACY_VERSION
}

export async function keepPrivacyConsent() {
  const store = await cookies()
  store.set({
    name: CONSENT_COOKIE,
    value: PRIVACY_VERSION,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: CONSENT_MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === "production",
  })
}

/**
 * 서버 액션 앞에서 본다. 동의가 없으면 화면을 새로 그려 동의를 다시 묻게 한다 —
 * 열어 둔 사이 동의가 지워졌거나 방침이 바뀐 화면은 그대로 두면 눌러도 계속 거절만 당한다.
 */
export async function askConsentIfMissing(): Promise<boolean> {
  if (await hasPrivacyConsent()) return false
  refresh()
  return true
}
