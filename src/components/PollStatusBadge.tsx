export default function PollStatusBadge({ closed }: { closed: boolean }) {
  if (closed) {
    return (
      <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1.5 font-display text-[13px] leading-none text-white">
        마감
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-track px-2.5 py-1.5 font-display text-[13px] leading-none text-brand">
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" />
      진행 중
    </span>
  )
}
