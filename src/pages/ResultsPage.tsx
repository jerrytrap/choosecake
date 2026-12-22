import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { deletePoll, getMyPolls, getResults } from '../api/polls'

const POLL_INTERVAL_MS = 3000

export default function ResultsPage() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const resultsQuery = useQuery({
    queryKey: ['results', code],
    queryFn: () => getResults(code!),
    enabled: !!code,
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.code === 'POLL_NOT_FOUND') && failureCount < 3,
    refetchInterval: (query) => {
      const error = query.state.error
      if (error instanceof ApiError && error.code === 'POLL_NOT_FOUND') {
        return false
      }
      return query.state.data?.closed ? false : POLL_INTERVAL_MS
    },
  })

  const myPollsQuery = useQuery({
    queryKey: ['myPolls'],
    queryFn: getMyPolls,
    retry: false,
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

  if (resultsQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4">
        <p className="text-gray-500">불러오는 중...</p>
      </main>
    )
  }

  if (resultsQuery.isError) {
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

  const result = resultsQuery.data
  if (!result) {
    return null
  }
  const isOwner = myPollsQuery.data?.some((myPoll) => myPoll.code === code) ?? false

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

      {!result.closed && <p className="text-center text-xs text-gray-400">실시간으로 갱신됩니다</p>}

      {errorMessage && <p className="text-center text-sm text-red-600">{errorMessage}</p>}

      {myPollsQuery.isError ? (
        <p className="text-center text-xs text-gray-400">
          관리자 권한을 확인하지 못했습니다.{' '}
          <button type="button" onClick={() => myPollsQuery.refetch()} className="underline">
            다시 확인
          </button>
        </p>
      ) : (
        isOwner && (
          <button
            type="button"
            disabled={deleteMutation.isPending}
            onClick={handleDelete}
            className="self-center text-sm font-medium text-red-500 underline disabled:opacity-50"
          >
            {deleteMutation.isPending ? '삭제하는 중...' : '투표 삭제하기'}
          </button>
        )
      )}
    </main>
  )
}
