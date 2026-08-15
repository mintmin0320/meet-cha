# meet-cha

재밌게 약속 장소를 정하는 서비스.

## 시작하기

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

## 스택

|               | 버전                         | 비고                                                                                |
| ------------- | ---------------------------- | ----------------------------------------------------------------------------------- |
| Next.js       | 16.3.1                       | App Router, 번들러는 Turbopack(기본)                                                |
| React         | 19.2.8                       |                                                                                     |
| TypeScript    | 5.9.3                        |                                                                                     |
| Tailwind CSS  | 3.4.19                       | v3 라인. `tailwind-merge` 는 v3 와 짝인 **2.x** 를 써야 한다 (3.x 는 Tailwind v4용) |
| 패키지 매니저 | pnpm 10.11.1                 |                                                                                     |
| 린트·포맷     | ESLint 9 (flat) + Prettier 3 | 포맷 규칙 충돌은 `eslint-config-prettier` 가 끈다                                   |

데이터 계층(Supabase)은 아직 붙이지 않았다.

## 폴더 구조

```
src/
  app/        라우트 전용 — page / layout / route 만 둔다. 화면 로직은 여기 두지 않는다
  features/   기능 단위. 화면보다 큰 덩어리를 여기서 관리한다
  shared/     여러 기능이 함께 쓰는 것
    ui/ hooks/ lib/ config/ styles/ assets/
```

**계층 방향은 한 방향이다: `app` → `features` → `shared`.**
역방향 import 는 ESLint 가 에러로 막는다 (`eslint.config.mjs`). 옛 프로젝트에서 `shared` 컴포넌트가 `features` 를 역참조하며 결합이 굳었던 전례가 있어 처음부터 걸어두었다.

## 규칙

1. **파일명 케이스를 섞지 않는다.** `tsconfig` 의 `forceConsistentCasingInFileNames` 가 켜져 있다. macOS 는 대소문자를 무시하지만 리눅스 CI 는 구분하므로, import 경로와 실제 파일명이 다르면 로컬만 통과하고 배포에서 깨진다.
2. **앱 주소를 하드코딩하지 않는다.** 공유 링크·리다이렉트는 `src/shared/config/env.ts` 의 `BASE_URL`(= `NEXT_PUBLIC_BASE_URL`)을 쓴다.
3. **계층을 거슬러 import 하지 않는다.** 위 폴더 구조 참고.

## 스크립트

```bash
pnpm dev      # 개발 서버
pnpm build    # 프로덕션 빌드
pnpm lint     # ESLint
pnpm format   # Prettier 적용
```
