import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { getPoll, vote } from '../api/polls'
import { hasVoted, markVoted } from '../lib/votedPolls'

export default function ParticipatePage() {
  const { code } = useParams<{ code: string }>()
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const pollQuery = useQuery({
    queryKey: ['poll', code],
    queryFn: () => getPoll(code!),
    enabled: !!code,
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

  if (!code) {
    return null
  }

  if (pollQuery.isLoading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4">
        <p className="text-gray-500">불러오는 중...</p>
      </main>
    )
  }

  if (pollQuery.isError) {
    const isNotFound =
      pollQuery.error instanceof ApiError && pollQuery.error.code === 'POLL_NOT_FOUND'
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-gray-700">
          {isNotFound ? '존재하지 않는 투표 코드입니다.' : '투표 정보를 불러오지 못했습니다.'}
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
  const voted = hasVoted(code)

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 py-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-gray-900">{poll.title}</h1>
        <p className="text-sm text-gray-500">참여 코드: {poll.code}</p>
      </div>

      {poll.closed ? (
        <p className="text-center text-gray-700">마감된 투표입니다.</p>
      ) : voted ? (
        <p className="text-center text-gray-700">투표가 완료되었습니다.</p>
      ) : (
        <div className="flex flex-col gap-4">
          <fieldset className="flex flex-col gap-2">
            {poll.options.map((option) => (
              <label
                key={option.id}
                className="flex cursor-pointer items-center gap-3 rounded-md border border-gray-300 px-4 py-3 has-[:checked]:border-gray-900"
              >
                <input
                  type="radio"
                  name="option"
                  value={option.id}
                  checked={selectedOptionId === option.id}
                  onChange={() => setSelectedOptionId(option.id)}
                  className="h-4 w-4"
                />
                <span className="text-base text-gray-900">{option.content}</span>
              </label>
            ))}
          </fieldset>

          {errorMessage && <p className="text-sm text-red-600">{errorMessage}</p>}

          <button
            type="button"
            disabled={selectedOptionId === null || voteMutation.isPending}
            onClick={() => selectedOptionId !== null && voteMutation.mutate(selectedOptionId)}
            className="rounded-md bg-gray-900 px-4 py-2.5 text-base font-semibold text-white hover:bg-gray-700 disabled:opacity-50"
          >
            {voteMutation.isPending ? '투표하는 중...' : '투표하기'}
          </button>
        </div>
      )}
    </main>
  )
}
