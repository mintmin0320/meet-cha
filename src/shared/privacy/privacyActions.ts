"use server"

import { keepConsent } from "./privacyConsent"

/** 둘 다 동의했을 때만 적는다. 쿠키가 바뀌면 보던 화면이 새로 그려져 시작 화면의 입력 칸이 나온다. */
export async function agreeToStart(formData: FormData) {
  if (formData.get("terms") !== "on" || formData.get("privacy") !== "on") return
  await keepConsent()
}
