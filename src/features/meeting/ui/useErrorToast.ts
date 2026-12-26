import { useEffect } from "react"
import toast from "react-hot-toast"

/** 서버가 돌려준 반려 사유를 짧은 알림으로 띄운다. 결과가 새로 올 때마다 한 번. */
export function useErrorToast(result: { error: string | null }) {
  // 반려 사유는 서버 액션의 결과로만 온다. 폼이 서버 액션을 그대로 받아야 JS 없이도 보내지므로
  // 결과를 받는 클라이언트 핸들러가 없다 — 알림(바깥 시스템)을 결과에 맞추는 자리가 여기뿐이다.
  useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (result.error) toast.error(result.error)
  }, [result])
}
