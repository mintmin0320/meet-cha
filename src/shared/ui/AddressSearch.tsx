"use client"

import { KakaoPostcodeEmbed, type Address } from "react-daum-postcode"

/** 주소 검색에서 고른 결과. `label` 은 동·건물명까지 붙여 사람이 알아보기 쉽게 만든 한 줄이다. */
export type PickedAddress = {
  roadAddress: string
  label: string
}

type AddressSearchProps = {
  onPick: (address: PickedAddress) => void
}

/** 도로명 주소 뒤에 동·건물명을 붙인다 — 주소만으로는 어디인지 떠올리기 어렵다. */
function toLabel(data: Address): string {
  if (data.addressType !== "R") return data.address

  const extras = [data.bname, data.buildingName].filter((part) => part !== "")
  return extras.length > 0
    ? `${data.address} (${extras.join(", ")})`
    : data.address
}

/** 주소 검색 위젯. 키가 필요 없다. 무엇을 위한 주소인지는 모른다 — 고른 값을 돌려줄 뿐이다. */
export function AddressSearch({ onPick }: AddressSearchProps) {
  return (
    <KakaoPostcodeEmbed
      className="overflow-hidden rounded-md border border-neutral-300"
      style={{ height: 420 }}
      onComplete={(data) =>
        onPick({
          roadAddress: data.roadAddress || data.address,
          label: toLabel(data),
        })
      }
    />
  )
}
