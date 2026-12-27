import { notFound } from "next/navigation"

import {
  isDevRemoteOn,
  readSeeded,
} from "@/features/meeting/devRemote/devRemote"
import { DevRemotePanel } from "@/features/meeting/devRemote/ui/DevRemotePanel"

/** 로컬에서만 뜨는 리모컨. `DEV_REMOTE=1` 이 아니면 없는 주소다. */
export default async function DevRemotePage({
  searchParams,
}: PageProps<"/dev-remote">) {
  if (!isDevRemoteOn()) notFound()

  const { error } = await searchParams
  return (
    <DevRemotePanel
      seeded={await readSeeded()}
      mockBuilt={process.env.NEXT_PUBLIC_ODSAY_MOCK === "1"}
      fakeLocationBuilt={process.env.NEXT_PUBLIC_FAKE_LOCATION === "1"}
      error={typeof error === "string" ? error : null}
    />
  )
}
