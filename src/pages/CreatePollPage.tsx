import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { createPoll, deletePoll, getMyPolls } from '../api/polls'

const MIN_OPTIONS = 2
const MAX_OPTIONS = 10
const MAX_LENGTH = 255

function toKstLocalDateTime(datetimeLocalValue: string): string {
  return `${datetimeLocalValue}:00`
}

export default function CreatePollPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [title, setTitle] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [closeAt, setCloseAt] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const myPollsQuery = useQuery({
    queryKey: ['myPolls'],
    queryFn: getMyPolls,
    retry: false,
  })

  const createMutation = useMutation({
    mutationFn: createPoll,
    onSuccess: (data) => {
      navigate(`/${data.code}`)
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'ALREADY_HAS_ACTIVE_POLL') {
        queryClient.invalidateQueries({ queryKey: ['myPolls'] })
      }
      setErrorMessage(error instanceof ApiError ? error.message : '투표를 만들지 못했습니다.')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (code: string) => deletePoll(code),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myPolls'] })
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'POLL_NOT_FOUND') {
        queryClient.invalidateQueries({ queryKey: ['myPolls'] })
        return
      }
      setErrorMessage(error instanceof ApiError ? error.message : '삭제에 실패했습니다.')
    },
  })

  function handleOptionChange(index: number, value: string) {
    setOptions((prev) => prev.map((option, i) => (i === index ? value : option)))
  }

  function addOption() {
    setOptions((prev) => (prev.length < MAX_OPTIONS ? [...prev, ''] : prev))
  }

  function removeOption(index: number) {
    setOptions((prev) => (prev.length > MIN_OPTIONS ? prev.filter((_, i) => i !== index) : prev))
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setErrorMessage(null)

    if (!title.trim()) {
      setErrorMessage('질문을 입력해주세요.')
      return
    }
    const trimmedOptions = options.map((option) => option.trim())
    if (trimmedOptions.some((option) => !option)) {
      setErrorMessage('선택지를 모두 입력해주세요.')
      return
    }

    createMutation.mutate({
      title: title.trim(),
      options: trimmedOptions,
      closeAt: closeAt ? toKstLocalDateTime(closeAt) : null,
    })
  }

  function handleDelete(code: string) {
    if (window.confirm('투표와 모든 선택지, 결과가 삭제됩니다. 되돌릴 수 없는데 계속할까요?')) {
      deleteMutation.mutate(code)
    }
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
        <p className="text-gray-700">내 투표 정보를 확인하지 못했습니다.</p>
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

  const myPolls = myPollsQuery.data ?? []

  if (myPolls.length > 0) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900">내 투표</h1>

        {errorMessage && <p className="text-sm text-red-600">{errorMessage}</p>}

        <div className="flex flex-col gap-4">
          {myPolls.map((poll) => (
            <div
              key={poll.code}
              className="flex flex-col gap-3 rounded-md border border-gray-300 p-4"
            >
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-gray-900">{poll.title}</h2>
                {poll.closed && (
                  <span className="rounded-full bg-gray-900 px-2 py-0.5 text-xs font-medium text-white">
                    마감
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500">참여 코드: {poll.code}</p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => navigate(`/${poll.code}`)}
                  className="text-sm font-medium text-gray-700 underline"
                >
                  투표 보기
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/${poll.code}/results`)}
                  className="text-sm font-medium text-gray-700 underline"
                >
                  결과 보기
                </button>
                <button
                  type="button"
                  disabled={deleteMutation.isPending}
                  onClick={() => handleDelete(poll.code)}
                  className="text-sm font-medium text-red-500 underline disabled:opacity-50"
                >
                  삭제하기
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900">투표 만들기</h1>

      <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="title" className="text-sm font-medium text-gray-700">
            질문
          </label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="점심 뭐 먹지?"
            maxLength={MAX_LENGTH}
            className="rounded-md border border-gray-300 px-3 py-2 text-base focus:border-gray-900 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-gray-700">선택지 (2~10개)</span>
          {options.map((option, index) => (
            <div key={index} className="flex gap-2">
              <input
                type="text"
                value={option}
                onChange={(event) => handleOptionChange(index, event.target.value)}
                placeholder={`선택지 ${index + 1}`}
                maxLength={MAX_LENGTH}
                className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-base focus:border-gray-900 focus:outline-none"
              />
              {options.length > MIN_OPTIONS && (
                <button
                  type="button"
                  onClick={() => removeOption(index)}
                  className="rounded-md border border-gray-300 px-3 text-gray-500 hover:bg-gray-50"
                  aria-label={`선택지 ${index + 1} 삭제`}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          {options.length < MAX_OPTIONS && (
            <button
              type="button"
              onClick={addOption}
              className="self-start text-sm font-medium text-gray-600 hover:text-gray-900"
            >
              + 선택지 추가
            </button>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="closeAt" className="text-sm font-medium text-gray-700">
            자동 마감 시각 (선택)
          </label>
          <input
            id="closeAt"
            type="datetime-local"
            value={closeAt}
            onChange={(event) => setCloseAt(event.target.value)}
            className="rounded-md border border-gray-300 px-3 py-2 text-base focus:border-gray-900 focus:outline-none"
          />
        </div>

        {errorMessage && <p className="text-sm text-red-600">{errorMessage}</p>}

        <button
          type="submit"
          disabled={createMutation.isPending}
          className="rounded-md bg-gray-900 px-4 py-2.5 text-base font-semibold text-white hover:bg-gray-700 disabled:opacity-50"
        >
          {createMutation.isPending ? '만드는 중...' : '투표 만들기'}
        </button>
      </form>
    </main>
  )
}
