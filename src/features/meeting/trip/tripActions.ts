"use server"

import { randomUUID } from "node:crypto"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import {
  readCoordinates,
  type Coordinates,
} from "@/shared/location/coordinates"

import { checkPrize, PRIZE_MAX_LENGTH, type PrizeCheck } from "../gacha/gacha"
import { drawCapsule } from "../gacha/gachaDraw"
import { checkPlaceAddress, type Place } from "../meeting"
import { meetingStore } from "../meetingStore"
import { readSeatToken } from "../participantSession"
import { seatCookie } from "../seatCookie"
import type { PlaceName } from "./currentPlace"
import { geocoder } from "./geocoder"
import { readRouteDrafts } from "./odsayRoute"
import { routeFinder } from "./routeFinder"
import {
  checkNote,
  markBestRoute,
  NOTE_MAX_LENGTH,
  selectedRoute,
  tripStep,
  tripStepPath,
  type NoteCheck,
  type Route,
  type TripStepResult,
} from "./trip"
import { routeSearchError } from "./ui/routeCopy"

/** 주소 검색으로 고른 장소 하나를 폼에서 읽는다. 검색 위젯을 거치지 않고도 값이 올 수 있어 모양을 본다. */
function readPlace(formData: FormData, prefix: string): Place | null {
  const roadAddress = checkPlaceAddress(formData.get(`${prefix}Address`))
  const label = checkPlaceAddress(formData.get(`${prefix}Label`))
  return roadAddress && label ? { label, roadAddress } : null
}

/**
 * 현재 위치로 채운 출발 지점에는 기기가 준 좌표가 같이 온다. 주소 검색으로 고른 곳에는 없다.
 * 숫자로 읽히지 않으면 없는 것으로 친다 — 그러면 서버가 주소로 좌표를 구한다.
 */
function readDeparture(formData: FormData): Place | null {
  const place = readPlace(formData, "departure")
  if (!place) return null

  const longitude = formData.get("departureLongitude")
  const latitude = formData.get("departureLatitude")
  if (typeof longitude !== "string" || typeof latitude !== "string")
    return place
  if (longitude === "" || latitude === "") return place

  const coordinates = readCoordinates({
    longitude: Number(longitude),
    latitude: Number(latitude),
  })
  return coordinates ? { ...place, coordinates } : place
}

/**
 * 지금 있는 곳의 주소를 돌려준다. 좌표는 **이 조회에만 쓰고 저장하지 않는다** —
 * 저장은 「여기서 출발」을 누르고 약속을 만들 때 한다.
 */
export async function describeCurrentPlace(
  input: unknown,
): Promise<PlaceName | null> {
  const coordinates = readCoordinates(input)
  if (!coordinates) return null

  const found = await geocoder.describe(coordinates)
  return found.status === "found" ? found.name : null
}

/**
 * 주소 하나의 좌표를 돌려준다. 만날 곳을 고르자마자 지도에 올리려는 것이다.
 * **표시에만 쓴다** — 약속을 만들 때는 서버가 주소로 좌표를 다시 구하고, 브라우저가 보낸 좌표는 받지 않는다.
 */
export async function locatePlace(input: unknown): Promise<Coordinates | null> {
  const roadAddress = checkPlaceAddress(input)
  if (!roadAddress) return null

  const found = await geocoder.locate(roadAddress)
  return found.status === "found" ? found.coordinates : null
}

const placesMissingError = "출발 지점과 만날 곳을 모두 검색해서 골라 주세요."

export type TripEndsResult =
  | { ok: true; from: Coordinates; to: Coordinates }
  | { ok: false; error: string }

/**
 * 경로를 조회할 두 지점의 좌표를 돌려준다. 경로 조회는 이 좌표로 브라우저가 한다.
 * 아직 약속을 만들지 않는다 — 경로를 못 찾으면 주소 화면에 남아 다시 고르게 하려는 것이다.
 */
export async function locateTripEnds(
  formData: FormData,
): Promise<TripEndsResult> {
  const departure = readDeparture(formData)
  const spot = readPlace(formData, "spot")
  if (!departure || !spot) return { ok: false, error: placesMissingError }

  const ends = await routeFinder.locate(departure, spot)
  return ends.ok ? ends : { ok: false, error: routeSearchError[ends.reason] }
}

/** 브라우저가 조회해 폼에 실어 보낸 경로 후보를 읽는다. 믿지 않고 모양을 다시 본다. */
function readRoutes(formData: FormData): Route[] | null {
  const sent = formData.get("routes")
  if (typeof sent !== "string") return null

  let parsed: unknown
  try {
    parsed = JSON.parse(sent)
  } catch {
    return null
  }

  const drafts = readRouteDrafts(parsed)
  // 번호는 서버가 붙인다.
  return drafts
    ? markBestRoute(drafts.map((draft) => ({ ...draft, id: randomUUID() })))
    : null
}

/**
 * 출발 지점과 만날 곳, 그 사이의 경로 후보를 받아 약속을 만들고, 만든 사람을 가는 사람으로 앉힌다.
 * 자리 배정은 서버가 한다 — 링크에는 약속 번호만 실린다.
 */
export async function startTrip(
  _previous: TripStepResult,
  formData: FormData,
): Promise<TripStepResult> {
  const departure = readDeparture(formData)
  const spot = readPlace(formData, "spot")
  if (!departure || !spot) return { error: placesMissingError }

  const routes = readRoutes(formData)
  if (!routes) return { error: routeSearchError.unavailable }

  // 주소로 정한 곳의 좌표는 서버가 주소로 다시 구한다. 현재 위치로 채운 출발 지점만 기기가 준 좌표를 쓴다.
  const ends = await routeFinder.locate(departure, spot)
  if (!ends.ok) return { error: routeSearchError[ends.reason] }

  const meeting = await meetingStore.create()
  const claim = await meetingStore.claimSeat(meeting.id)
  if (claim.status !== "claimed") {
    // 방금 만든 약속의 첫 자리라 여기 올 수 없다. 오면 저장소 불변식이 깨진 것이다.
    throw new Error(
      `약속 ${meeting.id} 의 첫 자리를 배정하지 못했다: ${claim.status}`,
    )
  }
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
    throw new Error(`약속 ${meeting.id} 에 만날 곳을 올리지 못했다`)

  await meetingStore.setTrip(meeting.id, {
    travelerId: traveler.id,
    proposalId: proposal.id,
    routes,
    selectedRouteId: null,
    note: null,
  })

  const cookieStore = await cookies()
  cookieStore.set(seatCookie(meeting.id, claim.token))

  redirect(tripStepPath(meeting.id, "chooseRoute"))
}

/**
 * 가는 사람의 걸음들이 함께 쓰는 앞단. **화면에 폼이 떠 있다는 건 권한 근거가 못 된다** —
 * 자리 쿠키로 누구인지 확인하고, 그 사람이 이 여정의 가는 사람인지 여기서 다시 본다.
 */
async function readTravelerContext(formData: FormData) {
  const meetingId = formData.get("meetingId")
  if (typeof meetingId !== "string") return null

  const token = await readSeatToken(meetingId)
  const me = token
    ? await meetingStore.findParticipantByToken(meetingId, token)
    : null
  const meeting = await meetingStore.find(meetingId)
  const trip = meeting?.trip
  const spot = meeting?.proposals.find(
    (proposal) => proposal.id === trip?.proposalId,
  )
  if (!me || !meeting || !trip || !spot || trip.travelerId !== me.id)
    return null

  return { meetingId, me, trip, spot }
}

const noSeatError =
  "이 약속의 가는 사람만 할 수 있어요. 처음부터 다시 해 주세요."

/** 경로 후보 가운데 하나를 고른다. 조건을 건 뒤에는 바꾸지 못한다 — 건 조건의 근거가 바뀌기 때문이다. */
export async function chooseRoute(
  _previous: TripStepResult,
  formData: FormData,
): Promise<TripStepResult> {
  const context = await readTravelerContext(formData)
  if (!context) return { error: noSeatError }
  if (context.spot.gacha) {
    return { error: "이미 뽑기를 등록해서 경로를 바꿀 수 없어요." }
  }

  const routeId = formData.get("routeId")
  const trip =
    typeof routeId === "string"
      ? await meetingStore.selectRoute(context.meetingId, routeId)
      : null
  if (!trip) return { error: "경로를 하나 골라 주세요." }

  redirect(`/m/${context.meetingId}/route-result`)
}

const prizeError: Record<Extract<PrizeCheck, { ok: false }>["reason"], string> =
  {
    empty: "뽑기에 넣을 조건을 적어 주세요.",
    tooLong: `조건은 ${PRIZE_MAX_LENGTH}자까지 적을 수 있어요.`,
  }

/** 가는 사람이 뽑기에 조건을 건다. 한 번 걸면 바꾸지 못한다. */
export async function registerPrize(
  _previous: TripStepResult,
  formData: FormData,
): Promise<TripStepResult> {
  const context = await readTravelerContext(formData)
  if (!context) return { error: noSeatError }
  if (!selectedRoute(context.trip)) {
    return { error: "경로를 먼저 골라 주세요." }
  }

  const prize = checkPrize(formData.get("prize"))
  if (!prize.ok) return { error: prizeError[prize.reason] }

  // 이미 걸려 있으면 저장소가 덮어쓰지 않는다. 두 번 눌러도 처음 건 조건이 남고, 다음 화면으로 간다.
  await meetingStore.setPrize(context.meetingId, context.spot.id, {
    prizeById: context.me.id,
    prize: prize.prize,
  })

  redirect(`/m/${context.meetingId}/gacha-create-wait`)
}

const noteError: Record<Extract<NoteCheck, { ok: false }>["reason"], string> = {
  empty: "남길 한마디를 고르거나 적어 주세요.",
  tooLong: `한마디는 ${NOTE_MAX_LENGTH}자까지 적을 수 있어요.`,
}

/** 링크를 받을 사람에게 남길 한마디를 붙인다. */
export async function saveNote(
  _previous: TripStepResult,
  formData: FormData,
): Promise<TripStepResult> {
  const context = await readTravelerContext(formData)
  if (!context) return { error: noSeatError }
  if (!context.spot.gacha) return { error: "뽑기를 먼저 등록해 주세요." }

  const note = checkNote(formData.get("note"))
  if (!note.ok) return { error: noteError[note.reason] }

  await meetingStore.setNote(context.meetingId, note.note)

  redirect(tripStepPath(context.meetingId, "share"))
}

/**
 * 링크를 받은 사람이 뽑는다. 가는 사람(조건을 건 쪽)은 못 뽑는다.
 * 이미 뽑혔으면 다시 뽑히지 않고 같은 결과로 간다.
 */
export async function drawTripGacha(formData: FormData): Promise<never> {
  const meetingId = formData.get("meetingId")
  if (typeof meetingId !== "string") redirect("/")

  const token = await readSeatToken(meetingId)
  const me = token
    ? await meetingStore.findParticipantByToken(meetingId, token)
    : null
  const meeting = await meetingStore.find(meetingId)
  const trip = meeting?.trip
  const spot = meeting?.proposals.find(
    (proposal) => proposal.id === trip?.proposalId,
  )
  const gacha = spot?.gacha

  // 자격이 없으면 아무 일도 일어나지 않는다. 약속 화면이 알맞은 곳으로 다시 보낸다.
  if (!me || !trip || !spot || !gacha || trip.travelerId === me.id) {
    redirect(`/m/${meetingId}`)
  }
  if (tripStep(trip, gacha) !== "share") redirect(`/m/${meetingId}`)

  await drawCapsule({
    meetingId,
    proposalId: spot.id,
    gacha,
    drawnById: me.id,
  })

  redirect(`/m/${meetingId}/gacha-draw-wait`)
}
