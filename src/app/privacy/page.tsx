import type { Metadata } from "next"
import type { ReactNode } from "react"

import { PRIVACY_EMAIL, PRIVACY_VERSION } from "@/shared/privacy/privacyVersion"
import { FlowTitle } from "@/shared/ui/FlowTitle"
import { StartLink } from "@/shared/ui/StartLink"

export const metadata: Metadata = { title: "개인정보 처리방침 · 밋챠" }

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-[28px]">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-[8px] flex flex-col gap-[8px] break-keep leading-[1.6] [overflow-wrap:anywhere]">
        {children}
      </div>
    </section>
  )
}

function List({ items }: { items: [name: string, text: string][] }) {
  return (
    <dl className="flex flex-col gap-[12px]">
      {items.map(([name, text]) => (
        <div key={name}>
          <dt className="font-bold">{name}</dt>
          <dd className="text-muted">{text}</dd>
        </div>
      ))}
    </dl>
  )
}

/** 여기 적은 것은 코드가 실제로 하는 일이다. 어디서 확인하는지는 `docs/specs/privacy.md`. */
export default function PrivacyPage() {
  return (
    <main className="min-h-dvh w-full bg-white px-[20px] pb-[40px] pt-[28px]">
      <FlowTitle>개인정보 처리방침</FlowTitle>
      <p className="mt-[8px] text-sm text-muted">시행일 {PRIVACY_VERSION}</p>
      <p className="mt-[16px] break-keep leading-[1.6]">
        밋챠는 로그인이 없습니다. 이름, 전화번호, 이메일을 받지 않습니다. 약속을
        만들고 오는 길을 보여 주는 데 필요한 것만 다룹니다.
      </p>

      <Section title="1. 모으는 것과 쓰는 곳">
        <List
          items={[
            [
              "약속을 만들 때",
              "출발지와 만날 곳의 주소와 좌표, 경로 후보와 고른 경로. 걸리는 시간과 교통비를 알아보고 보여 주는 데 씁니다.",
            ],
            [
              "뽑기를 걸고 뽑을 때",
              "뽑기 조건, 한마디, 뽑은 결과와 뽑은 때. 친구와 주고받는 데 씁니다.",
            ],
            [
              "현재 위치 (선택)",
              "시작 화면에서 기기의 위치를 허용하면, 지금 있는 곳의 주소를 찾고 지도에 표시하는 데 씁니다. 「여기서 출발」을 누르고 약속을 만들 때만 출발지로 저장합니다.",
            ],
            [
              "가는 중의 위치 (선택)",
              "「지금 출발해요」를 누른 뒤의 가장 최근 위치와 처음 출발한 자리, 출발하고 끝난 때와 끝난 까닭(도착, 직접 끔, 시간 지남). 친구에게 남은 거리를 보여 주고 도착을 알아내는 데 씁니다. 앱에서 「항상 허용」을 고르면 화면이 꺼져 있어도 모읍니다. 지나온 길은 저장하지 않습니다.",
            ],
            [
              "자동으로 생기는 것",
              "내 약속을 알아보는 쿠키, 동의했다는 쿠키, 접속 기록(IP 주소, 브라우저 종류, 접속한 때). 로그인 없이 약속을 이어 가고 서비스를 안전하게 운영하는 데 씁니다. 광고나 행동 분석에는 쓰지 않습니다.",
            ],
          ]}
        />
      </Section>

      <Section title="2. 친구에게 보이는 것">
        <p>
          약속 링크를 가진 사람은 누구나 걸리는 시간, 교통비, 타는 것과 갈아타는
          횟수, 한마디, 뽑은 결과를 볼 수 있습니다. 출발했는지, 도착했는지,
          공유를 껐는지도 보입니다. 가는 중에는 남은 거리와 만날 곳, 가는 사람의
          위치와 마지막으로 확인된 때가, 도착하면 실제로 걸린 시간이 보입니다.
          뽑은 친구의 시작 화면에는 출발 전에도 만날 곳이 나옵니다.
        </p>
        <p>
          출발지는 보여 주지 않습니다. 출발한 자리에서 300m를 벗어나기 전에는
          위치 대신 남은 거리만 보입니다.
        </p>
        <p>
          「내 링크」를 가진 사람은 가는 사람과 같은 화면을 봅니다. 친구에게
          보내지 마세요.
        </p>
      </Section>

      <Section title="3. 보관하는 기간">
        <List
          items={[
            [
              "가는 중의 위치와 출발한 자리",
              "도착하거나 공유를 끄면 바로 지웁니다. 출발하고 6시간이 지나면 공유가 끝나고, 그 뒤 누군가 약속을 처음 열 때 지웁니다.",
            ],
            [
              "약속에 적은 것",
              "삭제를 요청할 때까지 보관합니다. 요청을 받으면 지체 없이 지웁니다. 출발하고 끝난 때와 끝난 까닭도 약속과 같이 지웁니다.",
            ],
            [
              "쿠키",
              "내 약속 쿠키는 마지막으로 약속을 연 때부터 90일, 동의 쿠키는 1년입니다. 브라우저에서 직접 지울 수도 있습니다.",
            ],
            ["접속 기록", "서버를 맡은 회사가 정한 기간이 지나면 지워집니다."],
          ]}
        />
      </Section>

      <Section title="4. 맡기는 곳과 국외 이전">
        <p>
          서비스를 운영하려고 아래 회사의 서버를 씁니다. 약속을 만들거나 화면을
          열 때, 그리고 가는 중에 위치를 올릴 때(앱은 화면이 꺼져 있을 때도)
          암호화된 통신으로 전송됩니다.
        </p>
        <List
          items={[
            [
              "Supabase, Inc. (싱가포르에 저장)",
              "약속에 적은 것과 가는 중의 위치를 저장합니다. 3번에 적은 기간 동안 보관합니다. supabase.com/privacy",
            ],
            [
              "Vercel Inc. (미국)",
              "화면을 보여 주고 요청을 처리하며 접속 기록을 남깁니다. 주고받는 내용이 이 서버를 거칩니다. vercel.com/legal/privacy-policy",
            ],
          ]}
        />
        <p>
          국외 이전을 원하지 않으면 동의하지 않을 수 있지만, 그러면 약속을 만들
          수 없습니다. 이미 만들었다면 메일로 삭제를 요청해 주세요.
        </p>
      </Section>

      <Section title="5. 바깥 서비스로 나가는 것">
        <p>
          아래 서비스에는 누가 찾는지 적어 보내지 않습니다. 다만 브라우저가 직접
          부르는 곳은 접속한 IP 주소를 알 수 있습니다.
        </p>
        <List
          items={[
            [
              "카카오",
              "찾은 주소와 현재 위치의 좌표를 보내 주소와 좌표를 서로 바꿉니다. 지도와 주소 검색 창은 브라우저가 카카오에서 직접 받습니다. 지도는 나나 가는 사람의 위치를 가운데에 두고 그리므로, 카카오는 지도를 보는 동안 그 둘레가 어디인지 알 수 있습니다.",
            ],
            [
              "ODsay",
              "출발지와 만날 곳의 좌표를 브라우저가 보내 대중교통 경로를 찾습니다.",
            ],
          ]}
        />
        <p>
          약속 링크를 메신저로 보내면 그 메신저가 미리보기를 만들려고 걸리는
          시간, 교통비, 갈아타는 횟수를 읽어 갑니다. 대화방에 남은 미리보기는
          약속을 지워도 남을 수 있습니다.
        </p>
        <p>그 밖에는 법에 따른 요구가 없는 한 다른 곳에 주지 않습니다.</p>
      </Section>

      <Section title="6. 내 정보에 대한 권리">
        <p>
          언제든 내 정보를 보거나, 고치거나, 지우거나, 그만 쓰게 하거나, 동의를
          거둘 수 있습니다. 로그인이 없어서, 약속을 만든 사람이면 공유 화면의
          「내 링크」를, 뽑은 사람이면 약속 링크를 메일로 보내 주세요. 본인인지
          확인하는 데만 씁니다. 출발지처럼 만든 사람만 보는 정보는 「내 링크」로
          확인된 경우에만 알려 드립니다.
        </p>
        <p>
          위치는 기기 설정에서 언제든 끌 수 있고, 가는 중에는 「공유 끄기」로
          바로 멈출 수 있습니다.
        </p>
        <p>만 14세가 안 된 어린이의 정보는 받지 않습니다.</p>
      </Section>

      <Section title="7. 안전하게 지키는 방법">
        <p>
          모든 통신을 암호화하고, 저장소는 서버에서만 엽니다. 약속의 주인을
          확인하는 값은 저장소에 원래 값을 알 수 없게 바꿔 저장합니다.
        </p>
      </Section>

      <Section title="8. 문의">
        <p>
          개인정보 보호책임자: 밋챠 운영자
          <br />
          <a
            href={`mailto:${PRIVACY_EMAIL}`}
            className="inline-flex min-h-[44px] items-center font-bold text-blue01 underline underline-offset-4"
          >
            {PRIVACY_EMAIL}
          </a>
        </p>
        <p className="text-muted">
          다른 도움이 필요하면 개인정보침해신고센터(국번 없이 118,
          privacy.kisa.or.kr)나 개인정보분쟁조정위원회(1833-6972,
          kopico.go.kr)에 물어볼 수 있습니다.
        </p>
      </Section>

      <Section title="9. 방침이 바뀌면">
        <p>
          바뀐 내용과 시행일을 이 페이지에 적습니다. 모으는 것이나 쓰는 곳이
          바뀌면 동의를 다시 받습니다.
        </p>
      </Section>

      <StartLink className="mt-[28px] flex min-h-[44px] items-center text-muted" />
    </main>
  )
}
