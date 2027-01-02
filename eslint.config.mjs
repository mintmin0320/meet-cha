import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"
import prettier from "eslint-config-prettier/flat"
import effectRules from "eslint-plugin-react-you-might-not-need-an-effect"

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // 이펙트는 바깥 시스템과 맞출 때만 쓴다 (docs/development.md 「이펙트」).
  // 파생 상태·이펙트 연쇄·이펙트로 이벤트 처리 같은 쓰임을 에러로 막는다.
  effectRules.configs.strict,

  // 계층 방향을 강제한다: shared 는 아래층이므로 위층(features/app)을 몰라야 한다.
  // 옛 프로젝트에서 shared 컴포넌트가 features 를 역참조하며 결합이 굳었던 전례가 있다.
  {
    files: ["src/shared/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/features/*", "@/app/*", "**/features/*", "**/app/*"],
              message:
                "shared 는 features/app 을 import 할 수 없다. 필요한 값은 인자나 props 로 주입할 것.",
            },
          ],
        },
      ],
    },
  },

  // features 는 위층(app)을 몰라야 한다.
  // 기능 폴더가 지금은 meeting 하나라 features 끼리의 가로 참조 규칙은 아직 없다 — 둘째 기능이 생길 때 정한다.
  {
    files: ["src/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/app/*", "**/app/*"],
              message: "features 는 app(라우트)을 import 할 수 없다.",
            },
          ],
        },
      ],
    },
  },

  prettier,

  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // 앱 껍데기는 따로 검사한다 — 웹의 규칙(Next, 이펙트)이 맞지 않는다.
    "native/**",
    // 도구가 깔아 둔 스크립트는 우리 코드가 아니다.
    ".claude/**",
  ]),
])

export default eslintConfig
