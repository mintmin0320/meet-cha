import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // 웹과 앱이 같이 보는 메시지 약속. TypeScript 그대로 끌어 쓴다.
  transpilePackages: ["@meet-cha/bridge"],
}

export default nextConfig
