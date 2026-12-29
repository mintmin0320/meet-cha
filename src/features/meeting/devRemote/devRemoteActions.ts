"use server"

import { randomUUID } from "node:crypto"

import { cookies } from "next/headers"
import { notFound, redirect } from "next/navigation"

import { supabaseServer } from "@/shared/lib/supabaseServer"

import { checkPlaceAddress } from "../meeting"
import { meetingStore } from "../meetingStore"
import { seatCookie } from "../seatCookie"
import { mockOdsayBody } from "../trip/odsayMock"
import { readOdsayRoutes } from "../trip/odsayRoute"
import { routeFinder } from "../trip/routeFinder"
import { markBestRoute } from "../trip/trip"
import { presetNotes } from "../trip/ui/noteCopy"
import { isDevRemoteOn, readSeeded, writeSeeded } from "./devRemote"
import { readRemoteTarget, remotePath, remotePlans } from "./remoteTargets"

const DUMMY_PRIZE = "아이스크림 사 주기"

function backWithError(message: string): never {
  redirect(`/dev-remote?error=${encodeURIComponent(message)}`)
}

/**
 * 더미 약속을 만들어 고른 화면으로 보낸다. 주소는 **진짜로 좌표를 조회한다** —
 * 특정 주소에서 나는 문제를 여기서 다시 겪어 볼 수 있게 하려는 것이다. 경로 후보만 가짜다.
 * 걸음은 진짜 흐름과 같은 저장소 동작으로 채운다. 저장된 모양이 진짜 약속과 같다.
 */
export async function seedMeeting(formData: FormData): Promise<never> {
  if (!isDevRemoteOn()) notFound()

  const target = readRemoteTarget(formData.get("target"))
  const departureAddress = checkPlaceAddress(formData.get("departure"))
  const spotAddress = checkPlaceAddress(formData.get("spot"))
  if (!target || !departureAddress || !spotAddress)
    backWithError("갈 곳과 주소 둘을 모두 넣어 주세요.")
  const plan = remotePlans[target]

  const departure = { label: departureAddress, roadAddress: departureAddress }
  const spot = { label: spotAddress, roadAddress: spotAddress }
  const ends = await routeFinder.locate(departure, spot)
  if (!ends.ok) backWithError(`주소의 좌표를 찾지 못했어요 (${ends.reason}).`)

  const reading = readOdsayRoutes(mockOdsayBody)
  if (!reading.ok) throw new Error("가짜 경로 응답을 읽지 못했다")
  const routes = markBestRoute(
    reading.routes.map((draft) => ({ ...draft, id: randomUUID() })),
  )

  const meeting = await meetingStore.create()
  const claim = await meetingStore.claimSeat(meeting.id)
  if (claim.status !== "claimed")
    throw new Error(`더미 약속 ${meeting.id} 의 첫 자리를 배정하지 못했다`)
  const traveler = claim.participant

  await meetingStore.setDeparture(meeting.id, traveler.id, {
    ...departure,
    coordinates: ends.from,
  })
  const proposal = await meetingStore.addProposal(meeting.id, {
    participantId: traveler.id,
    kind: "spot",
    place: { ...spot, coordinates: ends.to },
  })
  if (!proposal)
    throw new Error(`더미 약속 ${meeting.id} 에 만날 곳을 올리지 못했다`)
  await meetingStore.setTrip(meeting.id, {
    travelerId: traveler.id,
    proposalId: proposal.id,
    routes,
    selectedRouteId: null,
    note: null,
  })

  if (plan.selectRoute) {
    const best = routes.find((route) => route.isBest) ?? routes[0]
    await meetingStore.selectRoute(meeting.id, best.id)
  }
  if (plan.setPrize) {
    await meetingStore.setPrize(meeting.id, proposal.id, {
      prizeById: traveler.id,
      prize: DUMMY_PRIZE,
    })
  }
  if (plan.writeNote) await meetingStore.setNote(meeting.id, presetNotes[0])
  if (plan.depart) await meetingStore.depart(meeting.id)
  // 위치를 올려 닿게 하지 않고 바로 도착으로 끝낸다. 걸린 시간은 「1분 미만」으로 나온다.
  if (plan.arrive) await meetingStore.endLiveTrip(meeting.id, "arrived")

  let token = claim.token
  if (plan.as === "receiver") {
    const seat = await meetingStore.claimSeat(meeting.id)
    if (seat.status !== "claimed")
      throw new Error(`더미 약속 ${meeting.id} 에 받는 사람을 앉히지 못했다`)
    token = seat.token
  }

  const cookieStore = await cookies()
  cookieStore.set(seatCookie(meeting.id, token))
  await writeSeeded([...(await readSeeded()), meeting.id])

  redirect(remotePath(meeting.id, target))
}

/** 리모컨이 이 브라우저에서 만든 더미 약속을 지운다. 다른 약속은 건드리지 않는다. */
export async function clearSeeded(): Promise<never> {
  if (!isDevRemoteOn()) notFound()

  const ids = await readSeeded()
  if (ids.length > 0) {
    const { error } = await supabaseServer()
      .from("meetings")
      .delete()
      .in("id", ids)
    if (error) backWithError(`더미 약속을 지우지 못했어요 (${error.message}).`)
  }
  await writeSeeded([])

  redirect("/dev-remote")
}
