import Image from "next/image"

/** 경로를 찾는 동안 보여 주는 화면. */
export function RouteSearching() {
  return (
    <div className="flex h-dvh flex-col items-center pt-[140px]">
      <Image
        src="/route/city-bus.svg"
        width={168}
        height={168}
        alt=""
        className="animate-pulse-grow"
        priority
      />
      <span className="font-title text-[22px] font-bold">
        경로를 찾고 있어요 🔍
      </span>
    </div>
  )
}
