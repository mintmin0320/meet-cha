"use client"

import {
  backgroundPermission,
  useBackgroundPermission,
} from "@/shared/location/useBackgroundPermission"
import { Button } from "@/shared/ui/Button"
import { Modal } from "@/shared/ui/Modal"

/**
 * 화면을 꺼도 위치가 이어지게 「항상 허용」을 부탁한다. 앱 안에서만 보인다.
 * 아직 묻지 않았으면 까닭부터 알리고, 거절했으면 화면이 켜진 동안만 보인다고 알린다.
 */
export function BackgroundPermissionNotice() {
  const permission = useBackgroundPermission()

  if (permission === "askable")
    return (
      // 바깥을 눌러도 닫히지 않는다. 허락할지는 다음에 뜨는 기기의 창에서 고른다.
      <Modal
        onClose={() => {}}
        className="flex w-[343px] max-w-[calc(100%-32px)] flex-col gap-[8px] rounded-[20px] px-[24px] py-[24px]"
      >
        <p className="text-center font-title text-xl font-bold leading-xl text-ink">
          폰을 주머니에 넣어도 돼요
        </p>
        <p className="mb-[12px] break-keep text-center text-[16px] leading-l text-muted">
          위치를 &lsquo;항상 허용&rsquo;으로 바꾸면 화면을 꺼도 친구가 오고 있는
          걸 볼 수 있어요. 도착하거나 공유를 끄면 위치를 더 읽지 않아요.
        </p>
        <Button
          type="button"
          theme="blue"
          className="w-full"
          onClick={() => backgroundPermission.ask()}
        >
          계속하기
        </Button>
      </Modal>
    )

  if (permission === "denied")
    return (
      <div className="mt-[12px] flex items-center justify-between gap-[12px]">
        <p role="status" className="break-keep text-[14px] text-muted">
          화면을 켜 둔 동안만 친구에게 보여요
        </p>
        <button
          type="button"
          className="h-[44px] shrink-0 text-[14px] text-ink underline underline-offset-4"
          onClick={() => backgroundPermission.openSettings()}
        >
          설정에서 바꾸기
        </button>
      </div>
    )

  return null
}
