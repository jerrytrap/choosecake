import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createPoll } from '../api/polls'
import { ApiError } from '../api/client'
import { saveAdminToken } from '../lib/adminToken'

const MIN_OPTIONS = 2
const MAX_OPTIONS = 10

function toKstLocalDateTime(datetimeLocalValue: string): string {
  return `${datetimeLocalValue}:00`
}

export default function CreatePollPage() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [closeAt, setCloseAt] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: createPoll,
    onSuccess: (data) => {
      saveAdminToken(data.code, data.adminToken)
      navigate(`/${data.code}`)
    },
    onError: (error) => {
      setErrorMessage(error instanceof ApiError ? error.message : '투표를 만들지 못했습니다.')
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

    mutation.mutate({
      title: title.trim(),
      options: trimmedOptions,
      closeAt: closeAt ? toKstLocalDateTime(closeAt) : null,
    })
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
          disabled={mutation.isPending}
          className="rounded-md bg-gray-900 px-4 py-2.5 text-base font-semibold text-white hover:bg-gray-700 disabled:opacity-50"
        >
          {mutation.isPending ? '만드는 중...' : '투표 만들기'}
        </button>
      </form>
    </main>
  )
}
