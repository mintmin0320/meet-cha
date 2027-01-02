# meet-cha

> 이 문서는 **모든 세션 공통 필수**만 담는다. 세부 규약은 필요한 스킬/에이전트에만 주입한다.
> 상한 40줄. 초과하면 `.claude/loop/OS.md` 또는 모드 플레이북으로 내린다.

## 이 프로젝트

- **가는 사람의 수고를 받는 쪽이 재밌게 체감하는 약속 서비스.** 가는 사람이 "이만큼 고생해서 간다"를 통보하며 뽑기에 조건을 걸고, 링크를 받은 여러 명이 그 부담을 보고 뽑는다. 장소를 같이 정하는 서비스가 아니다.
- 스택: **Next.js 풀스택 + Supabase.** 별도 백엔드를 두지 않는다. Supabase 는 **서버에서만** 부르고, 권한은 서버 액션이 자리 쿠키로 판정한다. 예외: 앱이 화면이 꺼진 동안 위치를 올리는 주소는 올리기 표로 판정한다.
- 옛 프로젝트(`provincial-minds`, 해커톤 '지방 격차' 주제)는 **부품 창고이자 아이디어 원본**이지 명세가 아니다. 제품이 다르다.
  → **옛 도메인 개념('지방', '서울 가기')을 딸려 들여오지 않는다.** 이름·문구·데이터 모양까지 새 제품 언어로 다시 짓는다.

## 작업 시작

- 모든 개발 작업은 `/dev` 로 시작한다. (에러 수정 / 기능 개발 / 리팩토링 / 기타)
- 스킬·에이전트·훅·루프 문서의 **수정은 `/os` 가 전담**한다. 일반 작업 중에 고치지 않는다.

## 소통 규약

- 메서드명·필드명 같은 저수준 디테일 나열 대신 **논리적 추상화 수준**으로 대화한다.
- 상대가 쉽게 유추할 수 있는 정보는 스펙에 넣지 않는다.
- 판정과 후속조치를 **먼저** 말하고, 그 다음 근거를 번호로 붙인다.
- **애매하면 추측하지 말고 묻는다.** 갈래가 갈리는 지점은 `AskUserQuestion` 으로 인터뷰한다 — 특히 네이밍·폴더 구조·작업 범위.
- **이름과 구조는 후보를 근거와 함께 제안하고, 결정은 사용자가 한다.** 임의로 확정하고 넘어가지 않는다.
- 작업마다 **중요도를 먼저 판단**하고 거기 맞게 힘을 쓴다. 사소한 걸 깊게 파거나 중요한 걸 대충 넘기지 않는다.

## 절대 규칙

- 머신 절대경로(`/Users/...`)를 문서·스킬·코드에 넣지 않는다. 프로젝트 루트 기준 상대경로만.
- 오래된 데이터는 없는 것보다 나쁘다. 사실과 어긋난 기록을 발견하면 그 자리에서 고치거나 지운다.

## 루프

- 작업이 끝나면 **반드시 꼬리를 남긴다**: 실행 기록 + 다음 작업 인계(`.claude/loop/next.md`).
- 기록은 `.claude/loop/` 아래에 모인다. 집계·계산은 `.claude/loop/bin/` 스크립트(결정적)가 한다.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
