import Link from "next/link"

import { FlowTitle } from "@/shared/ui/FlowTitle"

import { clearSeeded, seedMeeting } from "../devRemoteActions"
import { remotePlans, remoteTargets } from "../remoteTargets"

import { FakeLocationControl } from "./FakeLocationControl"
import { RouteModeSwitch } from "./RouteModeSwitch"

type DevRemotePanelProps = {
  /** 이 브라우저에서 만든 더미 약속의 번호 */
  seeded: string[]
  /** 경로 조회의 가짜 응답을 쓸 수 있게 빌드됐는가 */
  mockBuilt: boolean
  /** 가짜 위치를 쓸 수 있게 빌드됐는가 */
  fakeLocationBuilt: boolean
  error: string | null
}

const fieldStyle =
  "w-full rounded-lg bg-[#F4F4F4] p-[16px] text-sm text-ink outline-none"
const sectionTitle = "font-bold leading-[22.4px] tracking-[0.08px]"

/** 리모컨 화면. 로컬에서만 뜬다. */
export function DevRemotePanel({
  seeded,
  mockBuilt,
  fakeLocationBuilt,
  error,
}: DevRemotePanelProps) {
  return (
    <main className="min-h-dvh w-full bg-white px-[16px] pb-[40px] pt-[28px]">
      <FlowTitle>{`리모컨\n로컬에서만 보여요`}</FlowTitle>

      {error && (
        <p className="mt-[20px] rounded-lg bg-[#FFF1F1] p-[12px] text-sm text-[#D64545]">
          {error}
        </p>
      )}

      <section className="mt-[28px] flex flex-col gap-[12px]">
        <h2 className={sectionTitle}>
          <span className="text-blue01">더미 약속</span>을 만들어 바로 가기
        </h2>
        <form action={seedMeeting} className="flex flex-col gap-[12px]">
          <label className="flex flex-col gap-[6px] text-xs text-muted">
            출발 지점 (진짜로 좌표를 조회해요)
            <input
              name="departure"
              defaultValue="서울 중구 세종대로 110"
              className={fieldStyle}
            />
          </label>
          <label className="flex flex-col gap-[6px] text-xs text-muted">
            만날 곳
            <input
              name="spot"
              defaultValue="서울 강남구 강남대로 396"
              className={fieldStyle}
            />
          </label>
          <div className="grid grid-cols-2 gap-[8px]">
            {remoteTargets.map((target) => (
              <button
                key={target}
                type="submit"
                name="target"
                value={target}
                className="rounded-lg bg-[#E5EBFF] px-[12px] py-[14px] text-sm font-bold text-blue01"
              >
                {remotePlans[target].name}
              </button>
            ))}
          </div>
        </form>
      </section>

      <section className="mt-[36px] flex flex-col gap-[12px]">
        <h2 className={sectionTitle}>
          <span className="text-blue01">경로 조회</span>
        </h2>
        {mockBuilt ? (
          <RouteModeSwitch />
        ) : (
          <p className="text-sm text-muted">
            지금은 늘 진짜로 조회해요. 가짜 응답을 쓰려면 .env.local 에
            NEXT_PUBLIC_ODSAY_MOCK=1 을 넣고 다시 띄워요.
          </p>
        )}
      </section>

      <section className="mt-[36px] flex flex-col gap-[12px]">
        <h2 className={sectionTitle}>
          <span className="text-blue01">가짜 위치</span>
        </h2>
        {fakeLocationBuilt ? (
          <FakeLocationControl />
        ) : (
          <p className="text-sm text-muted">
            지금은 늘 진짜 위치를 써요. 가짜 위치를 쓰려면 .env.local 에
            NEXT_PUBLIC_FAKE_LOCATION=1 을 넣고 다시 띄워요.
          </p>
        )}
      </section>

      <section className="mt-[36px] flex flex-col gap-[12px]">
        <h2 className={sectionTitle}>
          만든 <span className="text-blue01">더미 약속</span> {seeded.length}개
        </h2>
        {seeded.length > 0 && (
          <>
            <ul className="flex flex-col gap-[8px]">
              {seeded.map((id) => (
                <li key={id}>
                  <Link
                    href={`/m/${id}`}
                    className="block truncate rounded-lg bg-[#F5F7FF] p-[12px] text-sm text-ink"
                  >
                    /m/{id}
                  </Link>
                </li>
              ))}
            </ul>
            <form action={clearSeeded}>
              <button
                type="submit"
                className="w-full rounded-lg bg-[#F4F4F4] px-[12px] py-[14px] text-sm font-bold text-ink"
              >
                더미 약속 모두 지우기
              </button>
            </form>
          </>
        )}
      </section>

      <section className="mt-[36px] flex gap-[8px]">
        <Link
          href="/address-search"
          className="flex-1 rounded-lg bg-[#F4F4F4] px-[12px] py-[14px] text-center text-sm font-bold text-ink"
        >
          시작 화면
        </Link>
        <Link
          href="/"
          className="flex-1 rounded-lg bg-[#F4F4F4] px-[12px] py-[14px] text-center text-sm font-bold text-ink"
        >
          첫 화면
        </Link>
      </section>
    </main>
  )
}
