import type { ProposalKind } from "../../meeting"

/**
 * 제안 종류를 화면 말로 옮긴다.
 * 폼(누를 것)과 이력(읽을 것) 두 곳이 같은 말을 써야 해서 한곳에 둔다 —
 * 갈라 두면 버튼에 적힌 말과 이력에 남는 말이 서로 어긋난다.
 */
export const proposalKindLabel: Record<ProposalKind, string> = {
  reach: "여기까지 갈게",
  spot: "여기서 만나자",
}
