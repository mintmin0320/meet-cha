import { useEffect } from "react"
import toast from "react-hot-toast"

/** 서버가 돌려준 반려 사유를 짧은 알림으로 띄운다. 결과가 새로 올 때마다 한 번. */
export function useErrorToast(result: { error: string | null }) {
  useEffect(() => {
    if (result.error) toast.error(result.error)
  }, [result])
}
