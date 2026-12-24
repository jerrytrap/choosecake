import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getMyPolls, getPoll, getResults, subscribeToResultsStream } from '../api/polls'
import { getShowResultsOnScreen } from '../lib/screenSettings'
import DashboardPage from './DashboardPage'

vi.mock('../api/polls', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/polls')>()
  return {
    ...actual,
    getMyPolls: vi.fn(),
    getPoll: vi.fn(),
    getResults: vi.fn(),
    subscribeToResultsStream: vi.fn(),
  }
})

const poll = {
  code: '123456',
  title: '점심 뭐 먹지?',
  options: [
    { id: 1, content: '한식' },
    { id: 2, content: '중식' },
  ],
  closeAt: null,
  closed: false,
}

const result = {
  code: '123456',
  title: '점심 뭐 먹지?',
  totalVotes: 1,
  options: [
    { id: 1, content: '한식', voteCount: 1 },
    { id: 2, content: '중식', voteCount: 0 },
  ],
  closed: false,
}

function renderPage() {
  const queryClient = new QueryClient()
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/123456/dashboard']}>
        <Routes>
          <Route path="/:code/dashboard" element={<DashboardPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('DashboardPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('생성자면 실시간 결과와 관리 버튼을 보여주고 스트림을 구독한다', async () => {
    vi.mocked(getMyPolls).mockResolvedValue([poll])
    vi.mocked(getPoll).mockResolvedValue(poll)
    vi.mocked(getResults).mockResolvedValue(result)
    vi.mocked(subscribeToResultsStream).mockReturnValue(vi.fn())

    renderPage()

    expect(await screen.findByRole('heading', { name: result.title })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '투표 마감하기' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '투표 삭제하기' })).toBeInTheDocument()
    expect(subscribeToResultsStream).toHaveBeenCalledWith(
      '123456',
      expect.any(Function),
      expect.any(Function),
    )
  })

  it('생성자가 아니면 접근이 막힌다', async () => {
    vi.mocked(getMyPolls).mockResolvedValue([])
    vi.mocked(getPoll).mockResolvedValue(poll)
    vi.mocked(getResults).mockResolvedValue(result)

    renderPage()

    expect(await screen.findByText('생성자만 볼 수 있는 페이지입니다.')).toBeInTheDocument()
    expect(subscribeToResultsStream).not.toHaveBeenCalled()
  })

  it('초기 REST 응답이 SSE보다 늦게 도착해도 최신 SSE 결과를 덮어쓰지 않는다', async () => {
    vi.mocked(getMyPolls).mockResolvedValue([poll])
    vi.mocked(getPoll).mockResolvedValue(poll)

    const staleResult = { ...result, totalVotes: 1 }
    const freshResult = { ...result, totalVotes: 5 }
    let resolveResults: (value: typeof result) => void = () => {}
    vi.mocked(getResults).mockReturnValue(
      new Promise((resolve) => {
        resolveResults = resolve
      }),
    )
    vi.mocked(subscribeToResultsStream).mockImplementation((_code, onResult) => {
      onResult(freshResult)
      return vi.fn()
    })

    renderPage()

    expect(await screen.findByText('총 5표')).toBeInTheDocument()

    resolveResults(staleResult)
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20))
    })

    expect(screen.getByText('총 5표')).toBeInTheDocument()
    expect(screen.queryByText('총 1표')).not.toBeInTheDocument()
  })

  it('스크린 표시 토글을 켜면 localStorage에 저장된다', async () => {
    const user = userEvent.setup()
    vi.mocked(getMyPolls).mockResolvedValue([poll])
    vi.mocked(getPoll).mockResolvedValue(poll)
    vi.mocked(getResults).mockResolvedValue(result)
    vi.mocked(subscribeToResultsStream).mockReturnValue(vi.fn())

    renderPage()

    const toggle = await screen.findByRole('checkbox')
    expect(getShowResultsOnScreen('123456')).toBe(false)

    await user.click(toggle)

    expect(getShowResultsOnScreen('123456')).toBe(true)
  })

  it('투표 화면 링크를 보여주고 투표 링크를 복사한다', async () => {
    const user = userEvent.setup()
    vi.mocked(getMyPolls).mockResolvedValue([poll])
    vi.mocked(getPoll).mockResolvedValue(poll)
    vi.mocked(getResults).mockResolvedValue(result)
    vi.mocked(subscribeToResultsStream).mockReturnValue(vi.fn())

    renderPage()

    expect(await screen.findByRole('link', { name: '투표 화면 보기' })).toHaveAttribute(
      'href',
      '/123456',
    )

    await user.click(screen.getByRole('button', { name: '투표 링크 복사하기' }))

    expect(await screen.findByText('복사했어요')).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toBe(`${window.location.origin}/123456`)
  })

  it('링크 복사에 실패하면 직접 복사할 수 있게 주소를 보여준다', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    vi.mocked(getMyPolls).mockResolvedValue([poll])
    vi.mocked(getPoll).mockResolvedValue(poll)
    vi.mocked(getResults).mockResolvedValue(result)
    vi.mocked(subscribeToResultsStream).mockReturnValue(vi.fn())

    renderPage()

    await user.click(await screen.findByRole('button', { name: '투표 링크 복사하기' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(`${window.location.origin}/123456`)
  })
})
