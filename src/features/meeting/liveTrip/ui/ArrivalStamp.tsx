/** 영수증에 찍는 도착 도장. 도착했을 때만 쓴다. 옆의 글이 도착을 말하므로 읽어 주지 않는다. */
export function ArrivalStamp() {
  return (
    <div
      aria-hidden
      className="flex h-[104px] w-[104px] shrink-0 animate-stamp items-center justify-center rounded-full border-4 border-stamp motion-reduce:animate-none"
    >
      <span className="-rotate-[14deg] text-2xl font-bold text-stamp">
        도착
      </span>
    </div>
  )
}
