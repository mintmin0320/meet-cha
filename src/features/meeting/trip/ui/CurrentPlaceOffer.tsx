type CurrentPlaceOfferProps = {
  label: string
  /** 위치가 정확하지 않을 수 있다 */
  rough: boolean
  onStartHere: () => void
}

/** 지금 있는 곳을 보여 주고, 누르면 출발 지점으로 삼는다. */
export function CurrentPlaceOffer({
  label,
  rough,
  onStartHere,
}: CurrentPlaceOfferProps) {
  return (
    <div className="flex items-center gap-[12px] rounded-lg border border-[#E5EBFF] p-[12px]">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted">지금 계신 곳</p>
        <p className="truncate text-sm text-ink">{label}</p>
        {rough && (
          <p className="text-xs text-[#E0843C]">
            위치가 정확하지 않을 수 있어요
          </p>
        )}
      </div>
      <button
        type="button"
        className="shrink-0 rounded-md bg-[#E5EBFF] px-[12px] py-[8px] text-sm font-bold text-blue01"
        onClick={onStartHere}
      >
        여기서 출발
      </button>
    </div>
  )
}
