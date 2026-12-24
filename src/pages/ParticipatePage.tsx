import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { getPoll, vote } from '../api/polls'
import AppHeader from '../components/AppHeader'
import { ClockIcon } from '../components/icons'
import { LogoMark } from '../components/Logo'
import { RetryButton } from '../components/StatusScreen'
import { formatRemaining } from '../lib/remainingTime'
import { hasVoted, markVoted } from '../lib/votedPolls'

const TICK_MS = 1000

function MobileShell({ tinted = false, children }: { tinted?: boolean; children: ReactNode }) {
  return (
    <div className={`flex min-h-dvh flex-col ${tinted ? 'bg-tint' : 'bg-white'}`}>
      <AppHeader compact />
      {children}
    </div>
  )
}

function MessageScreen({
  icon,
  title,
  description,
  pollTitle,
  closed = false,
}: {
  icon: ReactNode
  title: string
  description: ReactNode
  pollTitle?: string
  closed?: boolean
}) {
  return (
    <MobileShell tinted>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-7 px-5 pt-6 pb-10 text-center">
        {icon}
        <div className="flex flex-col gap-2.5">
          <h1 className="font-display text-[30px] leading-snug tracking-tight">{title}</h1>
          <p className="leading-relaxed text-muted">{description}</p>
        </div>
        {pollTitle && (
          <div className="flex w-full flex-col gap-1.5 rounded-[20px] border-[1.5px] border-line bg-white p-5 text-left">
            <span className="flex items-center gap-2 font-display text-[13px] text-muted">
              {closed ? (
                <>
                  투표
                  <span className="rounded-full bg-muted px-2 py-[3px] text-xs leading-none text-white">
                    마감
                  </span>
                </>
              ) : (
                '참여한 투표'
              )}
            </span>
            <h2 className="font-display text-lg leading-snug">{pollTitle}</h2>
          </div>
        )}
      </main>
    </MobileShell>
  )
}

function VotedIcon() {
  return (
    <span aria-hidden="true" className="relative flex h-30 w-30 items-center justify-center">
      <span className="flex h-full w-full items-center justify-center rounded-full border-[3px] border-line bg-white">
        <LogoMark size={84} />
      </span>
      <span className="absolute right-0 bottom-0 flex h-13 w-13 items-center justify-center rounded-full border-[5px] border-tint bg-brand text-white">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12l5 5 9-10" />
        </svg>
      </span>
    </span>
  )
}

function ClosedIcon() {
  return (
    <span
      aria-hidden="true"
      className="flex h-30 w-30 items-center justify-center rounded-full border-[3px] border-line bg-white text-muted"
    >
      <ClockIcon size={52} strokeWidth={2} />
    </span>
  )
}

export default function ParticipatePage() {
  const { code } = useParams<{ code: string }>()
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())

  const pollQuery = useQuery({
    queryKey: ['poll', code],
    queryFn: () => getPoll(code!),
    enabled: !!code,
    retry: false,
  })

  const voteMutation = useMutation({
    mutationFn: (optionId: number) => vote(code!, optionId),
    onSuccess: () => {
      markVoted(code!)
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'ALREADY_VOTED') {
        markVoted(code!)
        return
      }
      if (error instanceof ApiError && error.code === 'POLL_ALREADY_CLOSED') {
        pollQuery.refetch()
        return
      }
      setErrorMessage(error instanceof ApiError ? error.message : '투표에 실패했습니다.')
    },
  })

  const closeAtMs = pollQuery.data?.closeAt ? new Date(pollQuery.data.closeAt).getTime() : null
  // 서버 상태를 다시 받기 전이라도 마감 시간이 지나면 마감된 투표로 보여준다.
  const expired = closeAtMs !== null && now >= closeAtMs
  const ticking = closeAtMs !== null && !pollQuery.data?.closed && !expired
  useEffect(() => {
    if (!ticking) {
      return
    }
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [ticking])

  const { refetch } = pollQuery
  useEffect(() => {
    if (expired) {
      refetch()
    }
  }, [expired, refetch])

  if (!code) {
    return null
  }

  if (pollQuery.isLoading) {
    return (
      <MobileShell tinted>
        <main className="flex flex-1 items-center justify-center px-5">
          <p className="text-muted">불러오는 중...</p>
        </main>
      </MobileShell>
    )
  }

  const isNotFound =
    pollQuery.error instanceof ApiError && pollQuery.error.code === 'POLL_NOT_FOUND'
  // 이미 불러온 투표가 있으면 재조회에 실패해도 보던 화면을 유지한다.
  if (pollQuery.isError && (!pollQuery.data || isNotFound)) {
    return (
      <MobileShell tinted>
        <main className="flex flex-1 flex-col items-center justify-center gap-4 px-5 text-center">
          <p className="text-lg text-muted">
            {isNotFound ? '존재하지 않는 투표 코드입니다.' : '투표 정보를 불러오지 못했습니다.'}
          </p>
          {!isNotFound && <RetryButton onClick={() => pollQuery.refetch()} />}
        </main>
      </MobileShell>
    )
  }

  const poll = pollQuery.data
  if (!poll) {
    return null
  }

  if (poll.closed || expired) {
    return (
      <MessageScreen
        icon={<ClosedIcon />}
        title="마감된 투표예요"
        description={
          <>
            이 투표는 더 이상 참여할 수 없어요.
            <br />
            진행자의 안내를 기다려 주세요.
          </>
        }
        pollTitle={poll.title}
        closed
      />
    )
  }

  if (hasVoted(code)) {
    return (
      <MessageScreen
        icon={<VotedIcon />}
        title="투표했어요!"
        description={
          <>
            한 조각 잘 받았어요.
            <br />
            결과는 앞 화면에서 함께 봐요.
          </>
        }
        pollTitle={poll.title}
      />
    )
  }

  const remaining = closeAtMs !== null ? formatRemaining(closeAtMs - now) : null

  return (
    <MobileShell>
      <form
        className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-7 pb-6"
        onSubmit={(event) => {
          event.preventDefault()
          if (selectedOptionId !== null) {
            voteMutation.mutate(selectedOptionId)
          }
        }}
      >
        <div className="flex flex-col gap-2.5">
          {remaining && (
            <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-track px-2.5 py-1.5 font-display text-[13px] leading-none text-brand">
              <ClockIcon size={14} />
              {remaining} 남음
            </span>
          )}
          <h1 className="font-display text-[28px] leading-snug tracking-tight">{poll.title}</h1>
          <p className="text-[15px] text-muted">하나만 골라 주세요</p>
        </div>

        <fieldset className="flex flex-col gap-2.5">
          <legend className="sr-only">선택지</legend>
          {poll.options.map((option, index) => (
            <label
              key={option.id}
              className="flex min-h-14.5 cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] border-line bg-white px-4 py-3 text-[17px] has-checked:border-2 has-checked:border-brand has-checked:bg-track has-checked:font-display has-checked:text-brand"
            >
              <input
                type="radio"
                name="option"
                value={option.id}
                checked={selectedOptionId === option.id}
                onChange={() => setSelectedOptionId(option.id)}
                className="h-5 w-5 flex-none accent-brand"
              />
              <span
                aria-hidden="true"
                className="flex h-7 w-7 flex-none items-center justify-center rounded-full border-[1.5px] border-line bg-tint text-sm leading-none text-muted"
              >
                {index + 1}
              </span>
              <span>{option.content}</span>
            </label>
          ))}
        </fieldset>

        {errorMessage && <p className="text-sm text-danger">{errorMessage}</p>}

        <button
          type="submit"
          disabled={selectedOptionId === null || voteMutation.isPending}
          className="mt-auto h-14 flex-none rounded-2xl bg-brand font-display text-lg text-white hover:bg-brand-hover disabled:opacity-50"
        >
          {voteMutation.isPending ? '투표하는 중...' : '투표하기'}
        </button>
      </form>
    </MobileShell>
  )
}
