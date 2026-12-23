import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getPoll, getResults } from '../api/polls'
import { setShowResultsOnScreen } from '../lib/screenSettings'
import ScreenPage from './ScreenPage'

vi.mock('../api/polls', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/polls')>()
  return {
    ...actual,
    getPoll: vi.fn(),
    getResults: vi.fn(),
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
  totalVotes: 3,
  options: [
    { id: 1, content: '한식', voteCount: 2 },
    { id: 2, content: '중식', voteCount: 1 },
  ],
  closed: false,
}

function renderPage() {
  const queryClient = new QueryClient()
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/123456/screen']}>
        <Routes>
          <Route path="/:code/screen" element={<ScreenPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('ScreenPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('표시 설정이 꺼져있으면 선택지만 보여주고 득표수는 보여주지 않는다', async () => {
    vi.mocked(getPoll).mockResolvedValue(poll)
    vi.mocked(getResults).mockResolvedValue(result)

    renderPage()

    expect(await screen.findByRole('heading', { name: poll.title })).toBeInTheDocument()
    expect(screen.getByText('한식')).toBeInTheDocument()
    expect(screen.getByText('중식')).toBeInTheDocument()
    expect(screen.queryByText(/총 .*표/)).not.toBeInTheDocument()
    expect(getResults).not.toHaveBeenCalled()
  })

  it('표시 설정이 켜져있으면 실시간 결과를 보여준다', async () => {
    setShowResultsOnScreen('123456', true)
    vi.mocked(getPoll).mockResolvedValue(poll)
    vi.mocked(getResults).mockResolvedValue(result)

    renderPage()

    expect(await screen.findByRole('heading', { name: poll.title })).toBeInTheDocument()
    expect(await screen.findByText('총 3표')).toBeInTheDocument()
    expect(screen.getByText('2표 (67%)')).toBeInTheDocument()
  })

  it('참여 QR코드를 보여준다', async () => {
    vi.mocked(getPoll).mockResolvedValue(poll)
    vi.mocked(getResults).mockResolvedValue(result)

    const { container } = renderPage()

    expect(await screen.findByRole('heading', { name: poll.title })).toBeInTheDocument()
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('마감 시각이 있으면 남은 시간을 보여준다', async () => {
    vi.mocked(getPoll).mockResolvedValue({
      ...poll,
      closeAt: new Date(Date.now() + 5 * 60_000).toISOString().slice(0, 19),
    })
    vi.mocked(getResults).mockResolvedValue(result)

    renderPage()

    expect(await screen.findByText(/^남은 시간: /)).toBeInTheDocument()
  })

  it('마감된 투표면 QR코드 대신 마감 안내를 보여준다', async () => {
    vi.mocked(getPoll).mockResolvedValue({ ...poll, closed: true })
    vi.mocked(getResults).mockResolvedValue({ ...result, closed: true })

    const { container } = renderPage()

    expect(await screen.findByText('마감되었습니다.')).toBeInTheDocument()
    expect(container.querySelector('svg')).not.toBeInTheDocument()
  })
})
