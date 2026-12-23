import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import {
  closePoll,
  deletePoll,
  getMyPolls,
  getPoll,
  getResults,
  subscribeToResultsStream,
} from '../api/polls'
import type { PollResultResponse } from '../api/types'
import { formatRemaining } from '../lib/remainingTime'
import { getShowResultsOnScreen, setShowResultsOnScreen } from '../lib/screenSettings'

const POLL_INTERVAL_MS = 3000
const TICK_MS = 1000

export default function DashboardPage() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [streamFailed, setStreamFailed] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [showResultsOnScreen, setShowResultsOnScreenState] = useState(() =>
    code ? getShowResultsOnScreen(code) : false,
  )

  const myPollsQuery = useQuery({
    queryKey: ['myPolls'],
    queryFn: getMyPolls,
    retry: false,
  })
  const isOwner = myPollsQuery.data?.some((myPoll) => myPoll.code === code) ?? false

  const pollQuery = useQuery({
    queryKey: ['poll', code],
    queryFn: () => getPoll(code!),
    enabled: !!code,
    retry: false,
  })

  const hasStreamedRef = useRef(false)

  const resultsQuery = useQuery({
    queryKey: ['results', code],
    queryFn: async () => {
      const fetched = await getResults(code!)
      if (hasStreamedRef.current) {
        return queryClient.getQueryData<PollResultResponse>(['results', code]) ?? fetched
      }
      return fetched
    },
    enabled: !!code && isOwner,
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.code === 'POLL_NOT_FOUND') && failureCount < 3,
    refetchInterval: (query) => {
      if (!streamFailed) {
        return false
      }
      const error = query.state.error
      if (error instanceof ApiError && error.code === 'POLL_NOT_FOUND') {
        return false
      }
      return query.state.data?.closed ? false : POLL_INTERVAL_MS
    },
  })

  useEffect(() => {
    if (!code || !isOwner || streamFailed) {
      return
    }
    return subscribeToResultsStream(
      code,
      (result) => {
        hasStreamedRef.current = true
        queryClient.setQueryData<PollResultResponse>(['results', code], result)
      },
      () => {
        hasStreamedRef.current = false
        setStreamFailed(true)
      },
    )
  }, [code, isOwner, streamFailed, queryClient])

  const result = resultsQuery.data
  useEffect(() => {
    if (result?.closed) {
      return
    }
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [result?.closed])

  function handleToggleShowResults(value: boolean) {
    if (!code) {
      return
    }
    setShowResultsOnScreenState(value)
    setShowResultsOnScreen(code, value)
  }

  const closeMutation = useMutation({
    mutationFn: () => closePoll(code!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myPolls'] })
      pollQuery.refetch()
      resultsQuery.refetch()
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'INVALID_ADMIN_TOKEN') {
        setErrorMessage('이 브라우저에서 만든 투표가 아닙니다.')
        return
      }
      setErrorMessage(error instanceof ApiError ? error.message : '마감에 실패했습니다.')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => deletePoll(code!),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['poll', code] })
      queryClient.removeQueries({ queryKey: ['results', code] })
      queryClient.invalidateQueries({ queryKey: ['myPolls'] })
      navigate('/')
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'POLL_NOT_FOUND') {
        queryClient.removeQueries({ queryKey: ['poll', code] })
        queryClient.removeQueries({ queryKey: ['results', code] })
        queryClient.invalidateQueries({ queryKey: ['myPolls'] })
        navigate('/')
        return
      }
      setErrorMessage(error instanceof ApiError ? error.message : '삭제에 실패했습니다.')
    },
  })

  function handleDelete() {
    if (window.confirm('투표와 모든 선택지, 결과가 삭제됩니다. 되돌릴 수 없는데 계속할까요?')) {
      deleteMutation.mutate()
    }
  }

  if (!code) {
    return null
  }

  if (myPollsQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4">
        <p className="text-gray-500">불러오는 중...</p>
      </main>
    )
  }

  if (myPollsQuery.isError) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-gray-700">생성자 권한을 확인하지 못했습니다.</p>
        <button
          type="button"
          onClick={() => myPollsQuery.refetch()}
          className="text-sm font-medium text-gray-600 underline"
        >
          다시 시도
        </button>
      </main>
    )
  }

  if (!isOwner) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-gray-700">생성자만 볼 수 있는 페이지입니다.</p>
        <Link to="/" className="text-sm font-medium text-gray-600 underline">
          홈으로
        </Link>
      </main>
    )
  }

  if (resultsQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4">
        <p className="text-gray-500">불러오는 중...</p>
      </main>
    )
  }

  if (resultsQuery.isError || !result) {
    const isNotFound =
      resultsQuery.error instanceof ApiError && resultsQuery.error.code === 'POLL_NOT_FOUND'
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-gray-700">
          {isNotFound ? '삭제되었거나 존재하지 않는 투표입니다.' : '결과를 불러오지 못했습니다.'}
        </p>
        {!isNotFound && (
          <button
            type="button"
            onClick={() => resultsQuery.refetch()}
            className="text-sm font-medium text-gray-600 underline"
          >
            다시 시도
          </button>
        )}
      </main>
    )
  }

  const closeAt = pollQuery.data?.closeAt ?? null
  const remainingLabel = result.closed
    ? '마감되었습니다.'
    : closeAt
      ? `남은 시간: ${formatRemaining(new Date(closeAt).getTime() - now)}`
      : '자동 마감 시각이 설정되어 있지 않습니다.'

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 py-10">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-gray-900">{result.title}</h1>
          {result.closed && (
            <span className="rounded-full bg-gray-900 px-2 py-0.5 text-xs font-medium text-white">
              마감
            </span>
          )}
        </div>
        <p className="text-sm text-gray-500">참여 코드: {code}</p>
        <p className="text-sm text-gray-500">{remainingLabel}</p>
        <p className="text-sm text-gray-500">총 {result.totalVotes}표</p>
      </div>

      <div className="flex flex-col gap-3">
        {result.options.map((option) => {
          const percentage =
            result.totalVotes === 0 ? 0 : Math.round((option.voteCount / result.totalVotes) * 100)
          return (
            <div key={option.id} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-gray-900">{option.content}</span>
                <span className="text-gray-500">
                  {option.voteCount}표 ({percentage}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-gray-900"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>

      <label className="flex items-center justify-between gap-2 rounded-md border border-gray-300 px-4 py-3">
        <span className="text-sm font-medium text-gray-700">스크린에 실시간 결과 표시</span>
        <input
          type="checkbox"
          checked={showResultsOnScreen}
          onChange={(event) => handleToggleShowResults(event.target.checked)}
          className="h-5 w-5"
        />
      </label>

      <Link
        to={`/${code}/screen`}
        target="_blank"
        rel="noopener noreferrer"
        className="text-center text-sm font-medium text-gray-700 underline"
      >
        화면 열기
      </Link>

      {errorMessage && <p className="text-center text-sm text-red-600">{errorMessage}</p>}

      <div className="flex flex-col items-center gap-2">
        {!result.closed && (
          <button
            type="button"
            disabled={closeMutation.isPending}
            onClick={() => closeMutation.mutate()}
            className="text-sm font-medium text-gray-500 underline disabled:opacity-50"
          >
            {closeMutation.isPending ? '마감하는 중...' : '투표 마감하기'}
          </button>
        )}
        <button
          type="button"
          disabled={deleteMutation.isPending}
          onClick={handleDelete}
          className="text-sm font-medium text-red-500 underline disabled:opacity-50"
        >
          {deleteMutation.isPending ? '삭제하는 중...' : '투표 삭제하기'}
        </button>
      </div>
    </main>
  )
}
