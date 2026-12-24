import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { createPoll, deletePoll, getMyPolls } from '../api/polls'
import AppHeader from '../components/AppHeader'
import { ChartIcon, CloseIcon, PlusIcon, ScreenIcon } from '../components/icons'
import PollStatusBadge from '../components/PollStatusBadge'
import StatusScreen, { RetryButton } from '../components/StatusScreen'
import { loadTurnstile, type TurnstileApi } from '../lib/turnstile'

const MIN_OPTIONS = 2
const MAX_OPTIONS = 10
const MAX_LENGTH = 255
const MAX_CLOSE_HOURS = 6
const MAX_CLOSE_MINUTES = MAX_CLOSE_HOURS * 60
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY

const CLOSE_PRESETS = [
  { label: '5분', minutes: 5 },
  { label: '10분', minutes: 10 },
  { label: '30분', minutes: 30 },
  { label: '1시간', minutes: 60 },
  { label: '직접 지정', minutes: 'custom' },
] as const

type CloseOption = (typeof CLOSE_PRESETS)[number]['label']

function formatKstDateTime(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export default function CreatePollPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [title, setTitle] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [closeOption, setCloseOption] = useState<CloseOption>('5분')
  const [customHours, setCustomHours] = useState('')
  const [customMinutes, setCustomMinutes] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const turnstileContainerRef = useRef<HTMLDivElement>(null)
  const turnstileWidgetIdRef = useRef<string | null>(null)
  const turnstileApiRef = useRef<TurnstileApi | null>(null)

  const myPollsQuery = useQuery({
    queryKey: ['myPolls'],
    queryFn: getMyPolls,
    retry: false,
  })
  const myPolls = myPollsQuery.data ?? []
  const showCreateForm = !myPollsQuery.isLoading && !myPollsQuery.isError && myPolls.length === 0

  useEffect(() => {
    if (!showCreateForm) {
      return
    }
    let cancelled = false
    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !turnstileContainerRef.current) {
          return
        }
        turnstileApiRef.current = turnstile
        turnstileWidgetIdRef.current = turnstile.render(turnstileContainerRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          callback: (token) => setTurnstileToken(token),
          'expired-callback': () => setTurnstileToken(null),
          'error-callback': () => setTurnstileToken(null),
        })
      })
      .catch(() => {
        setErrorMessage('보안 인증 위젯을 불러오지 못했습니다.')
      })
    return () => {
      cancelled = true
      if (turnstileWidgetIdRef.current) {
        turnstileApiRef.current?.remove(turnstileWidgetIdRef.current)
        turnstileWidgetIdRef.current = null
      }
    }
  }, [showCreateForm])

  const createMutation = useMutation({
    mutationFn: createPoll,
    onSuccess: (data) => {
      navigate(`/${data.code}/dashboard`)
    },
    onError: (error) => {
      setTurnstileToken(null)
      if (turnstileWidgetIdRef.current) {
        turnstileApiRef.current?.reset(turnstileWidgetIdRef.current)
      }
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

  function resolveCloseMinutes(): number | null {
    const preset = CLOSE_PRESETS.find((option) => option.label === closeOption)
    if (!preset) {
      return null
    }
    if (preset.minutes !== 'custom') {
      return preset.minutes
    }
    const hours = Number(customHours)
    const minutes = Number(customMinutes)
    return hours * 60 + minutes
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

    const minutes = resolveCloseMinutes()
    if (minutes === null || minutes < 1 || minutes > MAX_CLOSE_MINUTES) {
      setErrorMessage(`마감 시간은 1분 이상 ${MAX_CLOSE_HOURS}시간 이내로 설정해주세요.`)
      return
    }
    const closeAt = formatKstDateTime(new Date(Date.now() + minutes * 60_000))

    if (!turnstileToken) {
      setErrorMessage('보안 인증을 완료해주세요.')
      return
    }

    createMutation.mutate({
      title: title.trim(),
      options: trimmedOptions,
      closeAt,
      turnstileToken,
    })
  }

  function handleDelete(code: string) {
    if (window.confirm('투표와 모든 선택지, 결과가 삭제됩니다. 되돌릴 수 없는데 계속할까요?')) {
      deleteMutation.mutate(code)
    }
  }

  if (myPollsQuery.isLoading) {
    return <StatusScreen message="불러오는 중..." />
  }

  if (myPollsQuery.isError) {
    return (
      <StatusScreen message="내 투표 정보를 확인하지 못했습니다.">
        <RetryButton onClick={() => myPollsQuery.refetch()} />
      </StatusScreen>
    )
  }

  if (myPolls.length > 0) {
    return (
      <div className="min-h-screen bg-tint">
        <AppHeader />
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 pt-16 pb-24">
          <div className="flex flex-col gap-3">
            <h1 className="font-display text-[40px] leading-tight tracking-tight">내 투표</h1>
            <p className="text-[17px] leading-relaxed text-muted">
              새 투표를 만들려면 지금 투표를 먼저 삭제해 주세요.
            </p>
            <p className="text-sm leading-relaxed break-keep text-muted">
              투표는 7일 뒤 자동으로 삭제돼요. 이 브라우저에서만 관리할 수 있고, 쿠키를 지우면 다시
              찾을 수 없어요.
            </p>
          </div>

          {errorMessage && <p className="text-sm text-danger">{errorMessage}</p>}

          <div className="flex flex-col gap-4">
            {myPolls.map((poll) => (
              <article
                key={poll.code}
                className="flex flex-col gap-5 rounded-3xl border-[1.5px] border-line bg-white p-7 shadow-[0_20px_48px_rgba(13,59,140,0.08)]"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <PollStatusBadge closed={poll.closed} />
                    <span className="text-sm text-muted">
                      참여 코드{' '}
                      <b className="font-display font-normal tracking-wider text-ink">
                        {poll.code}
                      </b>
                    </span>
                  </div>
                  <h2 className="font-display text-2xl leading-snug">{poll.title}</h2>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigate(`/${poll.code}/dashboard`)}
                    className="inline-flex h-12 items-center gap-2 rounded-2xl bg-brand px-5 font-display text-white hover:bg-brand-hover"
                  >
                    <ChartIcon />
                    대시보드
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/${poll.code}/screen`)}
                    className="inline-flex h-12 items-center gap-2 rounded-2xl border-[1.5px] border-line bg-white px-5 font-display text-brand hover:bg-track"
                  >
                    <ScreenIcon />
                    화면 띄우기
                  </button>
                  <button
                    type="button"
                    disabled={deleteMutation.isPending}
                    onClick={() => handleDelete(poll.code)}
                    className="ml-auto h-12 rounded-2xl border-[1.5px] border-danger bg-white px-5 font-display text-danger hover:bg-red-50 disabled:opacity-50"
                  >
                    삭제하기
                  </button>
                </div>
              </article>
            ))}
          </div>
        </main>
      </div>
    )
  }

  const inputClass =
    'h-13 w-full min-w-0 rounded-2xl border-[1.5px] border-line bg-white px-4 text-base text-ink placeholder:text-muted/70 focus:border-2 focus:border-brand focus:outline-none'
  const closeTimeInputClass =
    'h-11 w-16 rounded-full border-[1.5px] border-line bg-white text-center font-display text-base text-ink focus:border-2 focus:border-brand focus:outline-none'

  return (
    <div className="min-h-screen bg-tint">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-152 flex-col gap-8 px-6 pt-16 pb-24">
        <div className="flex flex-col gap-3.5">
          <span className="self-start rounded-full border-[1.5px] border-line bg-white px-3.5 py-2 font-display text-sm leading-none text-brand">
            새 투표
          </span>
          <h1 className="font-display text-[40px] leading-tight tracking-tight">투표 만들기</h1>
          <p className="text-[17px] leading-relaxed text-muted">
            질문과 선택지를 적으면 QR이 바로 준비돼요.
          </p>
        </div>

        <form
          className="flex flex-col gap-7 rounded-3xl border-[1.5px] border-line bg-white p-6 shadow-[0_20px_48px_rgba(13,59,140,0.08)] sm:p-8"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="title" className="font-display text-base">
              질문
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="점심 뭐 먹지?"
              maxLength={MAX_LENGTH}
              className={`${inputClass} text-[17px]`}
            />
          </div>

          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2 flex w-full items-center justify-between">
              <span className="font-display text-base">선택지</span>
              <span className="text-sm text-muted">
                {options.length} / {MAX_OPTIONS}
              </span>
            </legend>
            {options.map((option, index) => (
              <div key={index} className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="w-7 flex-none text-center font-display text-base text-brand"
                >
                  {index + 1}
                </span>
                <input
                  type="text"
                  value={option}
                  onChange={(event) => handleOptionChange(index, event.target.value)}
                  placeholder={`선택지 ${index + 1}`}
                  aria-label={`선택지 ${index + 1}`}
                  maxLength={MAX_LENGTH}
                  className={inputClass}
                />
                {options.length > MIN_OPTIONS && (
                  <button
                    type="button"
                    onClick={() => removeOption(index)}
                    className="flex h-11 w-11 flex-none items-center justify-center rounded-xl border-[1.5px] border-line bg-white text-muted hover:bg-tint"
                    aria-label={`선택지 ${index + 1} 삭제`}
                  >
                    <CloseIcon size={16} />
                  </button>
                )}
              </div>
            ))}
            {options.length < MAX_OPTIONS && (
              <button
                type="button"
                onClick={addOption}
                className="ml-9.5 flex h-13 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-[#9DB6DA] bg-[#F7FAFE] font-display text-brand hover:bg-track"
              >
                <PlusIcon />
                선택지 추가
              </button>
            )}
          </fieldset>

          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2 font-display text-base">
              자동 마감{' '}
              <span className="font-sans text-sm text-muted">· 최대 {MAX_CLOSE_HOURS}시간</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {CLOSE_PRESETS.map((preset) => {
                const selected = closeOption === preset.label
                return (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setCloseOption(preset.label)}
                    className={`h-11 rounded-full px-4.5 font-display text-[15px] ${
                      selected
                        ? 'border-2 border-brand bg-brand text-white'
                        : 'border-[1.5px] border-line bg-white text-ink hover:bg-tint'
                    }`}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>
            {closeOption === '직접 지정' ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  value={customHours}
                  onChange={(event) => setCustomHours(event.target.value.replace(/\D/g, ''))}
                  aria-label="마감까지 남은 시간"
                  className={closeTimeInputClass}
                />
                <span className="flex-none text-base">시간</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={3}
                  value={customMinutes}
                  onChange={(event) => setCustomMinutes(event.target.value.replace(/\D/g, ''))}
                  aria-label="마감까지 남은 분"
                  className={closeTimeInputClass}
                />
                <span className="flex-none text-base">분</span>
                <span className="flex-none text-sm text-muted">뒤 마감</span>
              </div>
            ) : (
              <p className="text-sm text-muted">만들고 {closeOption} 뒤에 자동으로 마감돼요.</p>
            )}
          </fieldset>

          <div ref={turnstileContainerRef} className="flex min-h-16.5 justify-center" />

          {errorMessage && <p className="text-sm text-danger">{errorMessage}</p>}

          <button
            type="submit"
            disabled={createMutation.isPending}
            className="h-14 rounded-2xl bg-brand font-display text-lg text-white hover:bg-brand-hover disabled:opacity-50"
          >
            {createMutation.isPending ? '만드는 중...' : '투표 만들기'}
          </button>
          <p className="-mt-3 text-center text-sm leading-relaxed break-keep text-muted">
            투표는 7일 뒤 자동으로 삭제돼요. 쿠키를 지우거나 시크릿 창을 닫으면 그 전에도 결과를
            보거나 관리할 수 없어요.
          </p>
        </form>
      </main>
    </div>
  )
}
