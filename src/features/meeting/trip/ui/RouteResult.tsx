import Image from "next/image"
import { Fragment } from "react"

import { pinnedToBottom } from "@/shared/ui/Button"
import { ButtonLink } from "@/shared/ui/ButtonLink"

import type { Route } from "../trip"

import {
  splitDuration,
  transportIcon,
  transportLabel,
  transportTextStyle,
} from "./routeCopy"

type RouteResultProps = {
  route: Route
  /** 만날 곳을 부르는 짧은 이름 */
  spotName: string
  /** 다음 걸음(뽑기 만들기)으로 가는 주소 */
  nextHref: string
}

/** 고른 경로로 가면 시간과 돈이 얼마나 드는지 한 화면으로 보여 준다. */
export function RouteResult({ route, spotName, nextHref }: RouteResultProps) {
  const { hours, minutes } = splitDuration(route.durationMinutes)

  return (
    <section className="mt-[58px] flex flex-col items-center gap-[42px] pb-[96px] text-center text-xl font-bold leading-xl tracking-[-0.4px] text-ink">
      <p>
        선택하신 교통수단은 <br />
        {route.transports.map((transport, index) => (
          <Fragment key={transport}>
            {index > 0 && ", "}
            <span className={transportTextStyle(transport)}>
              {transportLabel[transport]}
            </span>
          </Fragment>
        ))}{" "}
        이에요
      </p>
      <Image
        src={transportIcon(route.transports[0])}
        width={214}
        height={214}
        alt=""
        className="animate-pulse-grow"
        priority
      />
      <Image
        src="/icons/slider-button.svg"
        width={46}
        height={6}
        alt=""
        className="mb-[20px] mt-[48px]"
      />
      <p>
        <span className="text-blue01">{spotName}</span>에 도착하기까지 <br />
        편도{" "}
        {hours !== 0 && (
          <>
            <span className="text-blue01">{hours}</span>시간{" "}
          </>
        )}
        <span className="text-blue01">{minutes}</span>분
        <br />
        교통비{" "}
        <span className="text-blue01">
          {route.fareWon.toLocaleString("ko-KR")}
        </span>
        원이 소비돼요!
      </p>
      <ButtonLink href={nextHref} theme="blue" className={pinnedToBottom}>
        뽑기 만들기
      </ButtonLink>
    </section>
  )
}
