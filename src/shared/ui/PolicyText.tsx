import type { ReactNode } from "react"

/** 처리방침과 이용약관의 글 짜임. */
export function PolicySection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="mt-[28px]">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-[8px] flex flex-col gap-[8px] break-keep leading-[1.6] [overflow-wrap:anywhere]">
        {children}
      </div>
    </section>
  )
}

export function PolicyList({
  items,
}: {
  items: [name: string, text: string][]
}) {
  return (
    <dl className="flex flex-col gap-[12px]">
      {items.map(([name, text]) => (
        <div key={name}>
          <dt className="font-bold">{name}</dt>
          <dd className="text-muted">{text}</dd>
        </div>
      ))}
    </dl>
  )
}
