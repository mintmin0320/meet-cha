import "server-only"

import { createHash, randomBytes } from "node:crypto"

/**
 * 가진 것만으로 증명이 되는 값(자리의 증명, 올리기 표)을 만들고 저장할 모양으로 바꾼다.
 * 원문은 만든 그때 한 번만 내주고 저장하지 않는다. 저장소가 새도 남의 것으로 쓸 수 없게.
 */
export function createSecretToken(): string {
  return randomBytes(32).toString("base64url")
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex")
}
