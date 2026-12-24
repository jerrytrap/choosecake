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
import AppHeader from '../components/AppHeader'
import { LinkIcon, PhoneIcon, ScreenIcon } from '../components/icons'
import PollStatusBadge from '../components/PollStatusBadge'
import ResultBars from '../components/ResultBars'
import StatusScreen, { RetryButton } from '../components/StatusScreen'
import { formatRemaining } from '../lib/remainingTime'
import { getShowResultsOnScreen, setShowResultsOnScreen } from '../lib/screenSettings'

const POLL_INTERVAL_MS = 3000
const TICK_MS = 1000
const COPY_FEEDBACK_MS = 2000

export default function DashboardPage() {
  const { code } = useParams<{ code: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [streamFailed, setStreamFailed] = useState(false)
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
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

  useEffect(() => {
    if (copyStatus !== 'copied') {
      return
    }
    const timer = setTimeout(() => setCopyStatus('idle'), COPY_FEEDBACK_MS)
    return () => clearTimeout(timer)
  }, [copyStatus])

  const participateUrl = `${window.location.origin}/${code}`

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(participateUrl)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('failed')
    }
  }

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
      navigate('/new')
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'POLL_NOT_FOUND') {
        queryClient.removeQueries({ queryKey: ['poll', code] })
        queryClient.removeQueries({ queryKey: ['results', code] })
        queryClient.invalidateQueries({ queryKey: ['myPolls'] })
        navigate('/new')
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
    return <StatusScreen message="불러오는 중..." />
  }

  if (myPollsQuery.isError) {
    return (
      <StatusScreen message="생성자 권한을 확인하지 못했습니다.">
        <RetryButton onClick={() => myPollsQuery.refetch()} />
      </StatusScreen>
    )
  }

  if (!isOwner) {
    return (
      <StatusScreen message="생성자만 볼 수 있는 페이지입니다.">
        <Link
          to="/"
          className="inline-flex h-11 items-center rounded-2xl bg-brand px-5 font-display text-white hover:bg-brand-hover"
        >
          홈으로
        </Link>
      </StatusScreen>
    )
  }

  if (resultsQuery.isLoading) {
    return <StatusScreen message="불러오는 중..." />
  }

  if (resultsQuery.isError || !result) {
    const isNotFound =
      resultsQuery.error instanceof ApiError && resultsQuery.error.code === 'POLL_NOT_FOUND'
    return (
      <StatusScreen
        message={
          isNotFound ? '삭제되었거나 존재하지 않는 투표입니다.' : '결과를 불러오지 못했습니다.'
        }
      >
        {!isNotFound && <RetryButton onClick={() => resultsQuery.refetch()} />}
      </StatusScreen>
    )
  }

  const closeAt = pollQuery.data?.closeAt ?? null
  const remainingLabel = result.closed
    ? '마감되었습니다.'
    : closeAt
      ? formatRemaining(new Date(closeAt).getTime() - now)
      : '자동 마감 없음'

  const cardClass = 'flex flex-col rounded-3xl border-[1.5px] border-line bg-white p-6'

  return (
    <div className="min-h-screen bg-tint">
      <AppHeader>
        <Link to="/new" className="text-[15px] text-muted hover:text-ink">
          내 투표
        </Link>
      </AppHeader>
      <main className="mx-auto flex w-full max-w-280 flex-col gap-8 px-6 pt-12 pb-24">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <PollStatusBadge closed={result.closed} />
            <span className="text-sm text-muted">
              참여 코드 <b className="font-display font-normal tracking-wider text-ink">{code}</b>
            </span>
          </div>
          <h1 className="font-display text-4xl leading-tight tracking-tight">{result.title}</h1>
        </div>

        <div className="flex flex-wrap items-start gap-6">
          <section className="flex min-w-0 flex-[1_1_560px] flex-col gap-6 rounded-3xl border-[1.5px] border-line bg-white p-6 shadow-[0_20px_48px_rgba(13,59,140,0.08)] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl">
                {result.closed ? '최종 결과' : '실시간 결과'}
              </h2>
              <span className="font-display text-[15px] text-muted">총 {result.totalVotes}표</span>
            </div>
            <ResultBars
              options={result.options}
              totalVotes={result.totalVotes}
              label={`${result.title} 결과`}
            />
            {!result.closed && (
              <p className="text-sm text-muted">표가 들어오는 대로 바로 바뀌어요.</p>
            )}
          </section>

          <div className="flex max-w-full min-w-0 flex-[1_1_320px] flex-col gap-5">
            <section className={`${cardClass} gap-2`}>
              <h2 className="font-display text-base text-muted">남은 시간</h2>
              <p
                className={`font-display leading-tight text-brand ${
                  closeAt && !result.closed ? 'text-5xl' : 'text-3xl'
                }`}
              >
                {remainingLabel}
              </p>
            </section>

            <section className={`${cardClass} gap-2.5`}>
              <h2 className="mb-1.5 font-display text-base text-muted">투표 참여</h2>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand font-display text-white hover:bg-brand-hover"
              >
                <LinkIcon />
                <span aria-live="polite">
                  {copyStatus === 'copied' ? '복사했어요' : '투표 링크 복사하기'}
                </span>
              </button>
              {copyStatus === 'failed' && (
                <p role="alert" className="text-sm break-all text-danger">
                  복사하지 못했습니다. 링크를 직접 복사해 주세요: {participateUrl}
                </p>
              )}
              <Link
                to={`/${code}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-line bg-white font-display text-brand hover:bg-track"
              >
                <PhoneIcon />
                투표 화면 보기
              </Link>
            </section>

            <section className={`${cardClass} gap-4`}>
              <h2 className="font-display text-base text-muted">프로젝터 화면</h2>
              <label className="flex cursor-pointer items-center justify-between gap-4">
                <span className="flex flex-col gap-1">
                  <span className="font-display text-[17px]">실시간 결과 표시</span>
                  <span className="text-sm text-muted">끄면 질문과 선택지만 보여요</span>
                </span>
                <input
                  type="checkbox"
                  checked={showResultsOnScreen}
                  onChange={(event) => handleToggleShowResults(event.target.checked)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className="relative h-7.5 w-13 flex-none rounded-full bg-[#C9D6E8] transition-colors peer-checked:bg-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand after:absolute after:top-[3px] after:left-[3px] after:h-6 after:w-6 after:rounded-full after:bg-white after:shadow after:transition-all peer-checked:after:left-6.25 motion-reduce:transition-none motion-reduce:after:transition-none"
                />
              </label>
              <Link
                to={`/${code}/screen`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand font-display text-white hover:bg-brand-hover"
              >
                <ScreenIcon />
                화면 열기
              </Link>
            </section>

            <section className={`${cardClass} gap-2.5`}>
              <h2 className="mb-1.5 font-display text-base text-muted">투표 관리</h2>
              {errorMessage && <p className="text-sm text-danger">{errorMessage}</p>}
              {!result.closed && (
                <button
                  type="button"
                  disabled={closeMutation.isPending}
                  onClick={() => closeMutation.mutate()}
                  className="h-12 rounded-2xl border-[1.5px] border-line bg-white font-display text-brand hover:bg-track disabled:opacity-50"
                >
                  {closeMutation.isPending ? '마감하는 중...' : '투표 마감하기'}
                </button>
              )}
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={handleDelete}
                className="h-12 rounded-2xl border-[1.5px] border-danger bg-white font-display text-danger hover:bg-red-50 disabled:opacity-50"
              >
                {deleteMutation.isPending ? '삭제하는 중...' : '투표 삭제하기'}
              </button>
            </section>
          </div>
        </div>
      </main>
    </div>
  )
}
