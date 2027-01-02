# 밋챠 (meet-cha)

**meet**(만나다) + 가**챠**(뽑기) = **밋챠**

<img src="docs/plan/01.png" alt="밋챠: 멀리 가는 고생을 영수증으로 보내고, 친구가 뽑기로 갚는 약속 서비스" width="100%">

<img src="docs/plan/02.png" alt="약속이 잡히면 누군가는 늘 더 멀리서 와요" width="100%">

<img src="docs/plan/03.png" alt="고생은 영수증으로, 보답은 캡슐로" width="100%">

<img src="docs/plan/04.png" alt="만들기: 가는 사람이 영수증을 보내요" width="100%">

<img src="docs/plan/05.png" alt="받기: 친구는 링크만 열면 돼요" width="100%">

<img src="docs/plan/06.png" alt="만나는 날: 오는 길을 같이 지켜봐요" width="100%">

<img src="docs/plan/07.png" alt="화면은 세 가지 모습으로 말해요" width="100%">

<img src="docs/plan/08.png" alt="꼭 필요한 일만 맡아요" width="100%">

<sub>화면은 새 디자인 시안입니다. · [PDF 로 보기](docs/plan/meet-cha-plan.pdf)</sub>

## 친구에게 보내면

| 초대 링크                                                                                                                                                    | 밋챠 주소                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| <img src="docs/design/share/invite.png" alt="초대 링크의 미리보기: 친구가 오는 데 걸리는 시간 1시간 42분, 교통비 6,200원, 환승 2회가 적힌 영수증과 캡슐 셋"> | <img src="docs/design/share/default.png" alt="밋챠 주소의 미리보기: 캡슐 셋과 밋 + 가챠"> |

## 기술 스택

| 분야        | 사용 기술                                         |
| ----------- | ------------------------------------------------- |
| 웹          | Next.js 16 · React 19 · TypeScript · Tailwind CSS |
| 앱          | Expo (iOS)                                        |
| 데이터      | Supabase (PostgreSQL)                             |
| 지도 · 경로 | 카카오 지도 · 카카오 로컬 API · ODsay             |
| 테스트      | Vitest · Playwright                               |
| 배포 · CI   | Vercel · GitHub Actions                           |

## 문서

[개발 안내](docs/development.md) · [제품](docs/product.md) · [디자인 기준](docs/design.md) · [결정 기록](docs/decisions.md)
