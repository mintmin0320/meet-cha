import Link from "next/link"

import { buttonStyle } from "@/shared/ui/Button"
import { NoticeScreen } from "@/shared/ui/NoticeScreen"

/** 없는 약속 번호나 잘못된 주소로 들어왔을 때 닿는 곳. */
export default function NotFoundPage() {
  return (
    <NoticeScreen
      title="약속을 찾을 수 없어요"
      description="링크가 잘못됐거나 사라진 약속이에요."
    >
      <Link href="/address-search" className={buttonStyle("blue")}>
        새 약속 만들기
      </Link>
    </NoticeScreen>
  )
}
