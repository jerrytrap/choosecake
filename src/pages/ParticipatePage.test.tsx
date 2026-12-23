import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getPoll } from '../api/polls'
import { markVoted } from '../lib/votedPolls'
import ParticipatePage from './ParticipatePage'

vi.mock('../api/polls', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/polls')>()
  return {
    ...actual,
    getPoll: vi.fn(),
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

function renderPage() {
  const queryClient = new QueryClient()
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/123456']}>
        <Routes>
          <Route path="/:code" element={<ParticipatePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('ParticipatePage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('투표하지 않은 코드면 투표 폼이 보인다', async () => {
    vi.mocked(getPoll).mockResolvedValue(poll)

    renderPage()

    expect(await screen.findByRole('heading', { name: poll.title })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '투표하기' })).toBeInTheDocument()
  })

  it('선택지마다 생성 순서대로 번호가 붙는다', async () => {
    vi.mocked(getPoll).mockResolvedValue(poll)

    renderPage()

    await screen.findByRole('heading', { name: poll.title })
    expect(screen.getByText('1')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('이미 투표한 코드면 투표 폼 대신 완료 안내가 보인다', async () => {
    vi.mocked(getPoll).mockResolvedValue(poll)
    markVoted(poll.code)

    renderPage()

    expect(await screen.findByRole('heading', { name: poll.title })).toBeInTheDocument()
    expect(screen.getByText('투표했어요!')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '투표하기' })).not.toBeInTheDocument()
  })

  it('마감된 투표면 마감 안내가 보인다', async () => {
    vi.mocked(getPoll).mockResolvedValue({ ...poll, closed: true })

    renderPage()

    expect(await screen.findByRole('heading', { name: poll.title })).toBeInTheDocument()
    expect(screen.getByText('마감된 투표예요')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '투표하기' })).not.toBeInTheDocument()
  })
})
