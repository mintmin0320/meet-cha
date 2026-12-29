import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    // 앱 껍데기의 순수 규칙도 여기서 같이 돌린다 — 앱 쪽에는 테스트 도구를 따로 두지 않는다.
    include: [
      "src/**/*.test.ts",
      "native/src/**/*.test.ts",
      "bridge/src/**/*.test.ts",
    ],
  },
})
