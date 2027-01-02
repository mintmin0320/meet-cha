import type { Metadata } from "next"

import { CONTACT_EMAIL, TERMS_VERSION } from "@/shared/privacy/privacyVersion"
import { FlowTitle } from "@/shared/ui/FlowTitle"
import { PolicySection } from "@/shared/ui/PolicyText"
import { StartLink } from "@/shared/ui/StartLink"

export const metadata: Metadata = { title: "이용약관 · 밋챠" }

export default function TermsPage() {
  return (
    <main className="min-h-dvh w-full bg-white px-[20px] pb-[40px] pt-[28px]">
      <FlowTitle>이용약관</FlowTitle>
      <p className="mt-[8px] text-sm text-muted">적용일 {TERMS_VERSION}</p>
      <p className="mt-[16px] break-keep leading-[1.6]">
        밋챠를 쓸 때 서로 지킬 것입니다. 약속을 만들기 전에 동의를 받습니다.
      </p>

      <PolicySection title="1. 밋챠가 하는 일">
        <p>
          만나러 가는 사람이 오는 길의 수고를 친구에게 알리고, 친구가 뽑기로
          갚게 해 주는 서비스입니다. 가는 중에는 남은 거리를 보여 줍니다.
          무료이고, 로그인이 없습니다.
        </p>
        <p>만 14세 이상이면 약속을 만들 수 있습니다.</p>
      </PolicySection>

      <PolicySection title="2. 링크">
        <p>
          약속 링크를 가진 사람은 누구나 그 약속을 볼 수 있습니다. 믿는
          사람에게만 보내 주세요.
        </p>
        <p>
          「내 링크」는 약속을 만든 사람의 열쇠입니다. 친구에게 보내지 마세요.
          링크를 잃어버리면 약속을 다시 열지 못할 수 있습니다.
        </p>
      </PolicySection>

      <PolicySection title="3. 뽑기">
        <p>
          캡슐은 셋입니다. 하나에는 가는 사람이 건 조건이, 둘에는 밋챠가 정한
          것이 들어 있고, 그중 하나가 무작위로 나옵니다. 약속마다 먼저 누른 한
          사람이 한 번만 뽑습니다. 건 조건과 뽑은 결과는 바꿀 수 없습니다.
        </p>
        <p>
          뽑은 것을 갚는 일은 친구끼리의 약속입니다. 밋챠가 대신 갚거나 갚게
          하지 않고, 그에 대한 다툼은 서로 해결합니다.
        </p>
      </PolicySection>

      <PolicySection title="4. 시간, 교통비, 거리">
        <p>
          걸리는 시간과 교통비는 바깥 서비스에서 찾은 참고 값이고, 남은 거리는
          직선으로 잰 값입니다. 실제와 다를 수 있으니 중요한 일정은 따로 확인해
          주세요.
        </p>
      </PolicySection>

      <PolicySection title="5. 위치 공유">
        <p>
          「지금 출발해요」를 누른 사람의 위치만, 그 약속의 링크를 가진 사람에게
          보입니다. 도착하거나, 「공유 끄기」를 누르거나, 출발하고 6시간이
          지나면 끝납니다.
        </p>
        <p>
          한 번 끝나면 그 약속에서는 다시 출발할 수 없습니다. 위치를 어떻게
          다루는지는 개인정보 처리방침에 있습니다.
        </p>
      </PolicySection>

      <PolicySection title="6. 적은 내용과 삭제">
        <p>
          조건과 한마디처럼 내가 적은 내용의 권리는 나에게 있습니다. 밋챠는 그
          약속을 보여 주고 저장하는 데만 씁니다.
        </p>
        <p>
          약속을 지우고 싶으면 공유 화면의 「내 링크」를 아래 메일로 보내
          주세요. 지운 약속은 링크로 열 수 없고, 되살릴 수 없습니다. 대화방에
          이미 보낸 메시지와 미리보기는 남습니다.
        </p>
      </PolicySection>

      <PolicySection title="7. 하면 안 되는 일">
        <ul className="flex list-disc flex-col gap-[8px] pl-[20px]">
          <li>남의 위치를 속여서 알아내거나, 억지로 공유하게 하는 일</li>
          <li>돈내기를 하거나, 법에 어긋나거나 남을 괴롭히는 조건을 거는 일</li>
          <li>조건이나 한마디에 남의 개인정보를 적는 일</li>
          <li>받지 않은 링크로 남의 약속에 들어가려고 하는 일</li>
          <li>서비스를 고장 내거나 지나치게 많은 요청을 보내는 일</li>
        </ul>
        <p>
          이런 일이 있으면 그 약속을 지울 수 있습니다. 잘못됐다고 생각하면 아래
          메일로 알려 주세요.
        </p>
      </PolicySection>

      <PolicySection title="8. 서비스가 멈추거나 바뀔 때">
        <p>
          점검이나 고장으로 잠시 쓸 수 없을 때가 있습니다. 서비스를 그만두게
          되면 30일 전에 시작 화면에서 알립니다.
        </p>
        <p>
          무료로 제공하는 서비스라서, 운영자가 일부러 또는 크게 부주의해서 생긴
          일이 아니면 손해를 배상하지 않습니다. 법에서 달리 정한 것은 법을
          따릅니다.
        </p>
      </PolicySection>

      <PolicySection title="9. 약관이 바뀔 때">
        <p>
          바뀐 내용과 적용하는 날을 7일 전에 시작 화면에서 알립니다. 쓰는
          사람에게 불리한 내용이면 30일 전에 알립니다. 바뀐 뒤에는 동의를 다시
          받고, 동의하지 않으면 새 약속을 만들 수 없습니다.
        </p>
      </PolicySection>

      <PolicySection title="10. 문의">
        <p>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="inline-flex min-h-[44px] items-center font-bold text-blue01 underline underline-offset-4"
          >
            {CONTACT_EMAIL}
          </a>
        </p>
        <p>이 약관에는 대한민국 법을 적용합니다.</p>
      </PolicySection>

      <StartLink className="mt-[28px] flex min-h-[44px] items-center text-muted" />
    </main>
  )
}
