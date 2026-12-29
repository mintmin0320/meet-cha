/**
 * 리모컨이 데려다주는 곳 — 로컬에서 화면 하나를 보려고 앞의 걸음을 매번 다시 누르지 않으려는 것이다.
 *
 * 걸음에는 순서가 있다(경로 → 조건 → 한마디 → 출발 → 도착). 뒤의 화면으로 가려면 앞의 걸음이 다 채워져 있어야 한다.
 * 그 순서는 여기 한곳에서 정한다.
 */

export type RemoteTarget =
  | "routeChoice"
  | "routeResult"
  | "setPrize"
  | "writeNote"
  | "share"
  | "draw"
  | "onTheWay"
  | "coming"
  | "arrived"
  | "friendArrived"

export type RemotePlan = {
  /** 화면에 적는 이름 */
  name: string
  /** 가는 사람으로 들어가는가, 링크를 받은 사람으로 들어가는가 */
  as: "traveler" | "receiver"
  /** 미리 채워 둘 걸음 */
  selectRoute: boolean
  setPrize: boolean
  writeNote: boolean
  /** 가는 사람이 출발까지 눌러 둔 약속으로 만든다 */
  depart: boolean
  /** 출발한 뒤 만날 곳에 닿은 것으로 끝내 둔 약속으로 만든다 */
  arrive: boolean
  /** 약속 번호 뒤에 붙는 주소. 빈 값이면 약속의 링크 그대로다 */
  segment: string
}

export const remotePlans: Record<RemoteTarget, RemotePlan> = {
  routeChoice: {
    name: "경로 고르기",
    as: "traveler",
    selectRoute: false,
    setPrize: false,
    writeNote: false,
    depart: false,
    arrive: false,
    segment: "route-choice",
  },
  routeResult: {
    name: "경로 결과",
    as: "traveler",
    selectRoute: true,
    setPrize: false,
    writeNote: false,
    depart: false,
    arrive: false,
    segment: "route-result",
  },
  setPrize: {
    name: "조건 걸기",
    as: "traveler",
    selectRoute: true,
    setPrize: false,
    writeNote: false,
    depart: false,
    arrive: false,
    segment: "gacha-create",
  },
  writeNote: {
    name: "한마디",
    as: "traveler",
    selectRoute: true,
    setPrize: true,
    writeNote: false,
    depart: false,
    arrive: false,
    segment: "message-choice",
  },
  share: {
    name: "공유",
    as: "traveler",
    selectRoute: true,
    setPrize: true,
    writeNote: true,
    depart: false,
    arrive: false,
    segment: "share",
  },
  draw: {
    name: "받는 사람의 뽑기",
    as: "receiver",
    selectRoute: true,
    setPrize: true,
    writeNote: true,
    depart: false,
    arrive: false,
    segment: "",
  },
  onTheWay: {
    name: "가는 중 (가는 사람)",
    as: "traveler",
    selectRoute: true,
    setPrize: true,
    writeNote: true,
    depart: true,
    arrive: false,
    segment: "on-the-way",
  },
  coming: {
    name: "오고 있어요 (받는 사람)",
    as: "receiver",
    selectRoute: true,
    setPrize: true,
    writeNote: true,
    depart: true,
    arrive: false,
    segment: "",
  },
  arrived: {
    name: "도착 (가는 사람)",
    as: "traveler",
    selectRoute: true,
    setPrize: true,
    writeNote: true,
    depart: true,
    arrive: true,
    segment: "on-the-way",
  },
  friendArrived: {
    name: "친구가 도착했어요 (받는 사람)",
    as: "receiver",
    selectRoute: true,
    setPrize: true,
    writeNote: true,
    depart: true,
    arrive: true,
    segment: "",
  },
}

export const remoteTargets = Object.keys(remotePlans) as RemoteTarget[]

export function readRemoteTarget(value: unknown): RemoteTarget | null {
  return remoteTargets.find((target) => target === value) ?? null
}

export function remotePath(meetingId: string, target: RemoteTarget): string {
  const { segment } = remotePlans[target]
  return segment ? `/m/${meetingId}/${segment}` : `/m/${meetingId}`
}
