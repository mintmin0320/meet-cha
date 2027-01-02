"use server"

import { keepPrivacyConsent } from "./privacyConsent"

/** 동의를 적는다. 쿠키가 바뀌면 보던 화면이 새로 그려져 시작 화면의 입력 칸이 나온다. */
export async function agreeToPrivacy() {
  await keepPrivacyConsent()
}
