import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { getResults } from '../api/polls'

const POLL_INTERVAL_MS = 3000

export default function ResultsPage() {
  const { code } = useParams<{ code: string }>()

  const resultsQuery = useQuery({
    queryKey: ['results', code],
    queryFn: () => getResults(code!),
    enabled: !!code,
    refetchInterval: (query) => (query.state.data?.closed ? false : POLL_INTERVAL_MS),
  })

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
          {isNotFound ? '존재하지 않는 투표 코드입니다.' : '결과를 불러오지 못했습니다.'}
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
    </main>
  )
}
