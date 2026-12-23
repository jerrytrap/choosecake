import { useQuery } from '@tanstack/react-query'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { getPoll, getResults } from '../api/polls'
import { formatRemaining } from '../lib/remainingTime'
import { getShowResultsOnScreen, getShowResultsStorageKey } from '../lib/screenSettings'

const POLL_INTERVAL_MS = 3000
const TICK_MS = 1000

export default function ScreenPage() {
  const { code } = useParams<{ code: string }>()
  const [showResults, setShowResults] = useState(() =>
    code ? getShowResultsOnScreen(code) : false,
  )
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!code) {
      return
    }
    const storageKey = getShowResultsStorageKey(code)
    function handleStorage(event: StorageEvent) {
      if (event.key === storageKey) {
        setShowResults(event.newValue === 'true')
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [code])

  const pollQuery = useQuery({
    queryKey: ['poll', code],
    queryFn: () => getPoll(code!),
    enabled: !!code,
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.code === 'POLL_NOT_FOUND') && failureCount < 3,
    refetchInterval: (query) => (query.state.data?.closed ? false : POLL_INTERVAL_MS),
  })

  const resultsQuery = useQuery({
    queryKey: ['results', code],
    queryFn: () => getResults(code!),
    enabled: !!code && showResults,
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.code === 'POLL_NOT_FOUND') && failureCount < 3,
    refetchInterval: (query) => (query.state.data?.closed ? false : POLL_INTERVAL_MS),
  })

  const closed = pollQuery.data?.closed ?? false
  useEffect(() => {
    if (closed) {
      return
    }
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [closed])

  if (!code) {
    return null
  }

  if (pollQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-4">
        <p className="text-gray-500">불러오는 중...</p>
      </main>
    )
  }

  if (pollQuery.isError) {
    const isNotFound =
      pollQuery.error instanceof ApiError && pollQuery.error.code === 'POLL_NOT_FOUND'
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-gray-700">
          {isNotFound
            ? '삭제되었거나 존재하지 않는 투표입니다.'
            : '투표 정보를 불러오지 못했습니다.'}
        </p>
        {!isNotFound && (
          <button
            type="button"
            onClick={() => pollQuery.refetch()}
            className="text-sm font-medium text-gray-600 underline"
          >
            다시 시도
          </button>
        )}
      </main>
    )
  }

  const poll = pollQuery.data
  if (!poll) {
    return null
  }

  const results = showResults ? resultsQuery.data : undefined
  const participateUrl = `${window.location.origin}/${poll.code}`
  const remainingLabel = poll.closed
    ? '마감되었습니다.'
    : poll.closeAt
      ? `남은 시간: ${formatRemaining(new Date(poll.closeAt).getTime() - now)}`
      : null

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-8 px-6 py-10">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-bold text-gray-900">{poll.title}</h1>
          {poll.closed && (
            <span className="rounded-full bg-gray-900 px-2 py-0.5 text-sm font-medium text-white">
              마감
            </span>
          )}
        </div>

        {!poll.closed && (
          <div className="rounded-md border border-gray-300 bg-white p-3">
            <QRCodeSVG value={participateUrl} size={180} />
          </div>
        )}

        <div className="flex flex-col gap-1">
          <p className="text-base text-gray-500">참여 코드: {poll.code}</p>
          {remainingLabel && <p className="text-sm text-gray-500">{remainingLabel}</p>}
        </div>
      </div>

      {results ? (
        <div className="flex flex-col gap-4">
          <p className="text-center text-sm text-gray-500">총 {results.totalVotes}표</p>
          {results.options.map((option) => {
            const percentage =
              results.totalVotes === 0
                ? 0
                : Math.round((option.voteCount / results.totalVotes) * 100)
            return (
              <div key={option.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-base">
                  <span className="font-medium text-gray-900">{option.content}</span>
                  <span className="text-gray-500">
                    {option.voteCount}표 ({percentage}%)
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-gray-900"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {poll.options.map((option) => (
            <div
              key={option.id}
              className="rounded-md border border-gray-300 px-4 py-3 text-center text-lg text-gray-900"
            >
              {option.content}
            </div>
          ))}
        </div>
      )}
    </main>
  )
}
