import { NextResponse, type NextRequest } from "next/server"

import {
  renewedHeldSeats,
  renewedSeatCookie,
} from "@/features/meeting/seatCookie"

/**
 * 약속을 열 때마다 자리를 다시 90일로 늘리고, 그 약속을 「앉은 약속」 목록의 맨 앞에 둔다.
 *
 * 화면을 그리는 도중에는 쿠키를 쓸 수 없어서 요청 앞단에서 한다. 여는 요청(GET)만 본다 —
 * 서버 액션(POST)은 자리를 새로 심기도 해서, 여기서 옛 값을 같이 심으면 둘이 부딪친다.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next()
  if (request.method !== "GET") return response

  const sent = (name: string) => request.cookies.get(name)?.value
  const renewed = renewedSeatCookie(request.nextUrl.pathname, sent)
  if (renewed) response.cookies.set(renewed)

  const held = renewedHeldSeats(request.nextUrl.pathname, sent)
  if (held) response.cookies.set(held)

  return response
}

export const config = {
  matcher: "/m/:path*",
}
