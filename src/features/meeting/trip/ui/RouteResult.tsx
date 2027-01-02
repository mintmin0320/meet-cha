import { ButtonLink } from "@/shared/ui/ButtonLink"

import type { Route } from "../trip"

import { BurdenTotal } from "./BurdenTotal"
import { BurdenRows, Receipt, ReceiptDivider, ReceiptTitle } from "./Receipt"

type RouteResultProps = {
  route: Route
  /** 만날 곳을 부르는 짧은 이름 */
  spotName: string
  /** 다음 걸음(조건 걸기)으로 가는 주소 */
  nextHref: string
}

/** 고른 경로로 가면 얼마나 고생하는지 영수증으로 보여 준다. */
export function RouteResult({ route, spotName, nextHref }: RouteResultProps) {
  return (
    <>
      <Receipt fromSlot>
        <ReceiptTitle caption={`${spotName}까지 가는 값`}>
          내 고생 영수증
        </ReceiptTitle>
        <ReceiptDivider />
        <BurdenRows burden={route} />
        <ReceiptDivider />
        <BurdenTotal
          durationMinutes={route.durationMinutes}
          fareWon={route.fareWon}
        />
      </Receipt>
      <div className="mt-auto pt-[24px] text-center">
        <p className="mb-[16px] text-mist">이 고생, 그냥 넘어갈 수 없죠.</p>
        <ButtonLink href={nextHref} theme="yellow" className="w-full">
          갚을 것 정하기
        </ButtonLink>
      </div>
    </>
  )
}
