import type { PollResultOption } from '../api/types'

type ResultBarsSize = 'md' | 'lg' | 'lgDense'

interface ResultBarsProps {
  options: PollResultOption[]
  totalVotes: number
  label: string
  size?: ResultBarsSize
  sortByVotes?: boolean
}

// lg 계열은 1920×1080 스크린 무대 기준 크기다. lgDense는 선택지가 많을 때 쓴다.
const SIZE_CLASSES: Record<
  ResultBarsSize,
  { list: string; row: string; text: string; badge: string; bar: string; number: string }
> = {
  md: {
    list: 'gap-5',
    row: 'gap-2',
    text: 'text-[17px] leading-snug',
    badge: 'px-2 py-[3px] text-xs',
    bar: 'h-4',
    number: 'h-6 w-6 text-xs',
  },
  lg: {
    list: 'gap-6',
    row: 'gap-2.5',
    text: 'text-[44px] leading-tight',
    badge: 'px-3 py-1.5 text-[26px]',
    bar: 'h-10',
    number: 'h-10 w-10 text-2xl',
  },
  lgDense: {
    list: 'gap-3',
    row: 'gap-1.5',
    text: 'text-[32px] leading-tight',
    badge: 'px-2.5 py-1 text-xl',
    bar: 'h-5.5',
    number: 'h-8 w-8 text-base',
  },
}

export default function ResultBars({
  options,
  totalVotes,
  label,
  size = 'md',
  sortByVotes = false,
}: ResultBarsProps) {
  const maxCount = Math.max(0, ...options.map((option) => option.voteCount))
  const numberedOptions = options.map((option, index) => ({ option, number: index + 1 }))
  const orderedOptions = sortByVotes
    ? [...numberedOptions].sort((a, b) => b.option.voteCount - a.option.voteCount)
    : numberedOptions
  const classes = SIZE_CLASSES[size]

  return (
    <ul aria-label={label} className={`flex flex-col ${classes.list}`}>
      {orderedOptions.map(({ option, number }) => {
        const percentage = totalVotes === 0 ? 0 : Math.round((option.voteCount / totalVotes) * 100)
        const barWidth = maxCount === 0 ? 0 : (option.voteCount / maxCount) * 100
        const isLeader = maxCount > 0 && option.voteCount === maxCount
        return (
          <li key={option.id} className={`flex flex-col ${classes.row}`}>
            <div className={`flex items-center justify-between gap-3 font-display ${classes.text}`}>
              <span className="flex min-w-0 items-center gap-[0.3em]">
                <span
                  aria-hidden="true"
                  className={`flex flex-none items-center justify-center rounded-full border-[1.5px] border-line bg-tint leading-none text-muted ${classes.number}`}
                >
                  {number}
                </span>
                <span className="truncate">{option.content}</span>
                {isLeader && (
                  <span
                    className={`flex-none rounded-full bg-brand leading-none text-white ${classes.badge}`}
                  >
                    1위
                  </span>
                )}
              </span>
              <span className="flex-none">
                {option.voteCount}표 · {percentage}%
              </span>
            </div>
            <div className={`rounded-full bg-track ${classes.bar}`}>
              <div
                className={`h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none ${
                  isLeader ? 'bg-brand' : 'bg-accent'
                }`}
                style={{ width: `${barWidth}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
