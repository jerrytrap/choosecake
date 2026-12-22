import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { getMyPolls, getResults } from '../api/polls'
import ResultsPage from './ResultsPage'

vi.mock('../api/polls', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/polls')>()
  return {
    ...actual,
    getResults: vi.fn(),
    getMyPolls: vi.fn(),
  }
})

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
      <MemoryRouter initialEntries={['/123456/results']}>
        <Routes>
          <Route path="/:code/results" element={<ResultsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('ResultsPage', () => {
  it('내 투표 목록에 있는 코드면 삭제 버튼이 보인다', async () => {
    vi.mocked(getResults).mockResolvedValue(result)
    vi.mocked(getMyPolls).mockResolvedValue([
      { code: '123456', title: result.title, options: [], closeAt: null, closed: false },
    ])

    renderPage()

    expect(await screen.findByRole('heading', { name: result.title })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '투표 삭제하기' })).toBeInTheDocument()
  })

  it('삭제되었거나 존재하지 않는 투표면 안내만 보여주고 재시도 버튼은 없다', async () => {
    vi.mocked(getResults).mockRejectedValue(
      new ApiError(404, 'POLL_NOT_FOUND', '투표를 찾을 수 없습니다.'),
    )
    vi.mocked(getMyPolls).mockResolvedValue([])

    renderPage()

    expect(await screen.findByText('삭제되었거나 존재하지 않는 투표입니다.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '다시 시도' })).not.toBeInTheDocument()
  })
})
