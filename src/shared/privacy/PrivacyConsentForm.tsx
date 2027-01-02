import { SubmitButton } from "@/shared/ui/SubmitButton"

import { agreeToStart } from "./privacyActions"
import { PolicyLinks } from "./PolicyLinks"

const agreements = [
  { name: "terms", text: "이용약관에 동의해요 (필수)" },
  { name: "privacy", text: "개인정보 수집·이용에 동의해요 (필수)" },
]

const items = [
  {
    name: "모으는 것",
    text: "출발지와 만날 곳의 주소와 좌표, 경로, 뽑기 조건과 한마디, 출발하고 끝난 때, 쿠키와 접속 기록",
  },
  { name: "쓰는 곳", text: "경로를 찾고, 약속과 뽑기를 친구에게 보여 주기" },
  {
    name: "보내는 곳",
    text: "싱가포르(Supabase)에 저장하고 미국(Vercel)에서 처리해요. 주소와 경로를 찾으려고 카카오와 ODsay에도 보내요.",
  },
  {
    name: "보관",
    text: "삭제를 요청할 때까지. 가는 중의 위치는 도착하거나 공유를 끄면 지워요.",
  },
]

/**
 * 약속을 만들기 전에 한 번 받는 동의. 동의하기 전에는 시작 화면의 입력 칸을 그리지 않는다 —
 * 그 칸이 뜨면 위치 권한을 묻고, 지금 있는 곳의 주소를 찾으려고 좌표를 내보내기 때문이다.
 */
export function PrivacyConsentForm() {
  return (
    <form action={agreeToStart} className="pb-[10px] pt-[16px]">
      <div className="rounded-2xl bg-white p-[20px]">
        <dl className="flex flex-col gap-[16px]">
          {items.map(({ name, text }) => (
            <div key={name}>
              <dt className="text-sm text-muted">{name}</dt>
              <dd className="mt-[4px] break-keep text-ink">{text}</dd>
            </div>
          ))}
        </dl>
        <div className="my-[16px] h-px bg-line" />
        <p className="break-keep text-sm text-muted">
          현재 위치는 선택이에요. 기기가 따로 물어보고, 허용하면 주소를 찾으려고
          카카오에 보내요. 거절해도 주소를 검색해 시작할 수 있어요.
        </p>
        <p className="mt-[8px] break-keep text-sm text-muted">
          동의하지 않아도 되지만, 그러면 약속을 만들 수 없어요. 만 14세부터 쓸
          수 있어요.
        </p>
        <PolicyLinks />
      </div>
      <div className="mt-[8px] flex flex-col">
        {agreements.map(({ name, text }) => (
          <label
            key={name}
            className="flex min-h-[44px] items-center gap-[12px] break-keep"
          >
            <input
              type="checkbox"
              name={name}
              required
              className="size-[22px] shrink-0 accent-blue01"
            />
            {text}
          </label>
        ))}
      </div>
      <SubmitButton theme="blue" className="mt-[8px] w-full">
        만 14세 이상이고 동의해요
      </SubmitButton>
    </form>
  )
}
