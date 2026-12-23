import { useQuery } from '@tanstack/react-query'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { getPoll, getResults } from '../api/polls'
import { ClockIcon } from '../components/icons'
import Logo from '../components/Logo'
import ResultBars from '../components/ResultBars'
import { RetryButton } from '../components/StatusScreen'
import { formatRemaining } from '../lib/remainingTime'
import { getShowResultsOnScreen, getShowResultsStorageKey } from '../lib/screenSettings'

const POLL_INTERVAL_MS = 3000
const TICK_MS = 1000
const DENSE_OPTION_COUNT = 6
const STAGE_WIDTH = 1920
const STAGE_HEIGHT = 1080

function getStageScale() {
  return Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT)
}

// 스크린은 1920×1080 무대 하나로 그리고, 실제 화면 크기에 맞춰 비율 그대로 확대·축소한다.
function useStageScale() {
  const [scale, setScale] = useState(getStageScale)
  useEffect(() => {
    function handleResize() {
      setScale(getStageScale())
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])
  return scale
}

export default function ScreenPage() {
  const { code } = useParams<{ code: string }>()
  const [showResults, setShowResults] = useState(() =>
    code ? getShowResultsOnScreen(code) : false,
  )
  const [now, setNow] = useState(() => Date.now())
  const stageScale = useStageScale()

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
      <main className="flex min-h-screen items-center justify-center bg-white px-6">
        <p className="text-2xl text-muted">불러오는 중...</p>
      </main>
    )
  }

  if (pollQuery.isError) {
    const isNotFound =
      pollQuery.error instanceof ApiError && pollQuery.error.code === 'POLL_NOT_FOUND'
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center">
        <p className="text-2xl text-muted">
          {isNotFound
            ? '삭제되었거나 존재하지 않는 투표입니다.'
            : '투표 정보를 불러오지 못했습니다.'}
        </p>
        {!isNotFound && <RetryButton onClick={() => pollQuery.refetch()} />}
      </main>
    )
  }

  const poll = pollQuery.data
  if (!poll) {
    return null
  }

  const results = showResults ? resultsQuery.data : undefined
  const participateUrl = `${window.location.origin}/${poll.code}`
  const remainingLabel = poll.closeAt
    ? `${formatRemaining(new Date(poll.closeAt).getTime() - now)} 남음`
    : null

  const dense = poll.options.length > DENSE_OPTION_COUNT

  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-hidden bg-white">
      <main
        className="flex flex-none flex-col gap-8 bg-white px-16 pt-10 pb-12"
        style={{
          width: STAGE_WIDTH,
          height: STAGE_HEIGHT,
          transform: `scale(${stageScale})`,
        }}
      >
        <Logo />

        <div className="grid min-h-0 flex-1 grid-cols-[3fr_2fr] gap-14">
          <div className={`flex min-w-0 flex-col justify-center ${dense ? 'gap-6' : 'gap-8'}`}>
            <h1
              className={`font-display leading-tight tracking-tight ${
                dense ? 'text-[48px]' : 'text-[56px]'
              }`}
            >
              {poll.title}
            </h1>
            {results ? (
              <ResultBars
                options={results.options}
                totalVotes={results.totalVotes}
                label={`${poll.title} 결과`}
                size={dense ? 'lgDense' : 'lg'}
                sortByVotes
              />
            ) : (
              <ol className={`flex flex-col ${dense ? 'gap-2.5' : 'gap-4.5'}`}>
                {poll.options.map((option, index) => (
                  <li
                    key={option.id}
                    className={`flex items-center rounded-3xl border-[1.5px] border-line bg-tint font-display leading-tight ${
                      dense ? 'gap-4 px-6 py-2.5 text-[32px]' : 'gap-5 px-8 py-5 text-[44px]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex flex-none items-center justify-center rounded-full bg-brand text-white ${
                        dense ? 'h-11 w-11 text-xl' : 'h-14 w-14 text-[28px]'
                      }`}
                    >
                      {index + 1}
                    </span>
                    {option.content}
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="flex min-h-0 min-w-0 flex-col gap-4">
            {poll.closed ? (
              <div className="flex h-28 flex-none items-center justify-center rounded-3xl bg-muted font-display text-[56px] leading-none text-white">
                마감되었습니다.
              </div>
            ) : (
              remainingLabel && (
                <div className="flex h-28 flex-none items-center justify-center gap-5 rounded-3xl bg-track px-6 font-display text-[64px] leading-none whitespace-nowrap text-brand">
                  <ClockIcon size={54} />
                  {remainingLabel}
                </div>
              )
            )}

            {!poll.closed && (
              <>
                {/* 결과 표시를 켜고 꺼도 QR 크기가 같도록 이 칸은 높이를 고정한다. */}
                <div className="flex h-24 flex-none items-center justify-center gap-4 rounded-3xl bg-tint px-6">
                  {results ? (
                    <>
                      <span className="font-display text-[28px] text-muted">지금까지</span>
                      <span className="font-display text-[52px] leading-none text-brand">
                        총 {results.totalVotes}표
                      </span>
                    </>
                  ) : (
                    <span className="font-display text-[34px] text-muted">
                      휴대폰 카메라로 QR을 찍어 주세요
                    </span>
                  )}
                </div>

                <div className="flex min-h-0 flex-1 flex-col items-center gap-3.5 rounded-[28px] border-[1.5px] border-line bg-white p-6 text-center shadow-[0_20px_48px_rgba(13,59,140,0.10)]">
                  <div className="flex min-h-0 w-full flex-1 items-center justify-center">
                    <QRCodeSVG
                      value={participateUrl}
                      size={512}
                      fgColor="#0F1E3D"
                      title="참여용 QR 코드"
                      style={{ width: '100%', height: '100%' }}
                    />
                  </div>
                  <div className="flex items-baseline gap-4">
                    <span className="font-display text-[28px] text-muted">참여 코드</span>
                    <span className="font-display text-[44px] leading-none tracking-[0.1em] text-brand">
                      {poll.code}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
