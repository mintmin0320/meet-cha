import { rowActionStyle } from "./LocationField"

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
    <div className="flex items-center gap-[12px] py-[10px] pl-[34px]">
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted">지금 계신 곳</p>
        <p className="break-keep text-ink [overflow-wrap:anywhere]">{label}</p>
        {rough && (
          <p className="text-sm text-orange01">
            위치가 정확하지 않을 수 있어요
          </p>
        )}
      </div>
      <button type="button" className={rowActionStyle} onClick={onStartHere}>
        여기서 출발
      </button>
    </div>
  )
}
