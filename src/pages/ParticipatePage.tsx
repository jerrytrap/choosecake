import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { closePoll, deletePoll, getMyPolls, getPoll, vote } from '../api/polls'
import { hasVoted, markVoted } from '../lib/votedPolls'

export default function ParticipatePage() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const pollQuery = useQuery({
    queryKey: ['poll', code],
    queryFn: () => getPoll(code!),
    enabled: !!code,
  })

  const myPollsQuery = useQuery({
    queryKey: ['myPolls'],
    queryFn: getMyPolls,
    retry: false,
  })

  const voteMutation = useMutation({
    mutationFn: (optionId: number) => vote(code!, optionId),
    onSuccess: () => {
      markVoted(code!)
      navigate(`/${code}/results`)
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'ALREADY_VOTED') {
        markVoted(code!)
        navigate(`/${code}/results`)
        return
      }
      if (error instanceof ApiError && error.code === 'POLL_ALREADY_CLOSED') {
        navigate(`/${code}/results`)
        return
      }
      setErrorMessage(error instanceof ApiError ? error.message : '투표에 실패했습니다.')
    },
  })

  const closeMutation = useMutation({
    mutationFn: () => closePoll(code!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myPolls'] })
      pollQuery.refetch()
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
  const isOwner = myPollsQuery.data?.some((myPoll) => myPoll.code === code) ?? false
  const voted = hasVoted(code)

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 py-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-gray-900">{poll.title}</h1>
        <p className="text-sm text-gray-500">참여 코드: {poll.code}</p>
      </div>

      {poll.closed ? (
        <div className="flex flex-col gap-3 text-center">
          <p className="text-gray-700">마감된 투표입니다.</p>
          <button
            type="button"
            onClick={() => navigate(`/${code}/results`)}
            className="rounded-md bg-gray-900 px-4 py-2.5 text-base font-semibold text-white hover:bg-gray-700"
          >
            결과 보기
          </button>
        </div>
      ) : voted ? (
        <div className="flex flex-col gap-3 text-center">
          <p className="text-gray-700">이미 투표를 완료했습니다.</p>
          <button
            type="button"
            onClick={() => navigate(`/${code}/results`)}
            className="rounded-md bg-gray-900 px-4 py-2.5 text-base font-semibold text-white hover:bg-gray-700"
          >
            결과 보기
          </button>
        </div>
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

      {myPollsQuery.isError ? (
        <p className="text-center text-xs text-gray-400">
          관리자 권한을 확인하지 못했습니다.{' '}
          <button type="button" onClick={() => myPollsQuery.refetch()} className="underline">
            다시 확인
          </button>
        </p>
      ) : (
        isOwner && (
          <div className="flex flex-col items-center gap-2">
            {!poll.closed && (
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
        )
      )}
    </main>
  )
}
