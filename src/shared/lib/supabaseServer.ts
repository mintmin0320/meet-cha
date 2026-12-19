import "server-only"

import { createClient, type SupabaseClient } from "@supabase/supabase-js"

/**
 * 서버에서만 쓰는 Supabase 연결.
 *
 * secret 키로 붙는다 — 권한 규칙(RLS)을 건너뛰는 키라 **브라우저로 나가면 안 된다.**
 * 누가 무엇을 할 수 있는지는 이 연결을 쓰는 서버 코드가 판정한다.
 */

let client: SupabaseClient | null = null

export function supabaseServer(): SupabaseClient {
  if (client) return client

  const url = process.env.SUPABASE_URL?.trim()
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim()
  if (!url || !secretKey) {
    throw new Error(
      "SUPABASE_URL 과 SUPABASE_SECRET_KEY 가 필요하다. .env.example 을 보고 .env.local 에 채운다.",
    )
  }

  client = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      // 약속은 늘 지금 값을 읽어야 한다. 프레임워크가 조회 결과를 붙들고 있지 않게 한다.
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  })
  return client
}
