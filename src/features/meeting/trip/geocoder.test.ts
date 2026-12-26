import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { readAddress } from "./geocoder"

describe("좌표가 가리키는 자리의 주소를 읽는다", () => {
  it("도로명 주소가 있으면 그 주소에 건물 이름을 붙여 보여 준다", () => {
    expect(
      readAddress({
        documents: [
          {
            road_address: {
              address_name: "서울 중구 세종대로 110",
              building_name: "서울특별시청",
            },
            address: { address_name: "서울 중구 태평로1가 31" },
          },
        ],
      }),
    ).toEqual({
      status: "found",
      name: {
        roadAddress: "서울 중구 세종대로 110",
        label: "서울 중구 세종대로 110 (서울특별시청)",
      },
    })
  })

  it("건물 이름이 없으면 도로명 주소만 보여 준다", () => {
    expect(
      readAddress({
        documents: [
          {
            road_address: {
              address_name: "서울 중구 세종대로 110",
              building_name: "",
            },
            address: { address_name: "서울 중구 태평로1가 31" },
          },
        ],
      }),
    ).toMatchObject({ name: { label: "서울 중구 세종대로 110" } })
  })

  it("도로명 주소가 없는 곳은 지번 주소로 채워진다", () => {
    expect(
      readAddress({
        documents: [
          {
            road_address: null,
            address: { address_name: "서울 영등포구 여의도동 85-1" },
          },
        ],
      }),
    ).toEqual({
      status: "found",
      name: {
        roadAddress: "서울 영등포구 여의도동 85-1",
        label: "서울 영등포구 여의도동 85-1",
      },
    })
  })

  it("주소가 하나도 없는 자리(바다 위)는 찾지 못한 것이다", () => {
    expect(readAddress({ documents: [] })).toEqual({ status: "notFound" })
    expect(
      readAddress({ documents: [{ road_address: null, address: null }] }),
    ).toEqual({ status: "notFound" })
  })

  it("응답을 읽을 수 없으면 조회가 안 된 것이다", () => {
    for (const broken of [null, "오류", {}, { documents: "없음" }]) {
      expect(readAddress(broken)).toEqual({ status: "unavailable" })
    }
  })
})
