import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { getMyPolls, getPoll } from '../api/polls'
import { markVoted } from '../lib/votedPolls'
import ParticipatePage from './ParticipatePage'

vi.mock('../api/polls', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/polls')>()
  return {
    ...actual,
    getPoll: vi.fn(),
    getMyPolls: vi.fn(),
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

  it('내 투표 목록에 있는 코드면 마감/삭제 버튼이 보인다', async () => {
    vi.mocked(getPoll).mockResolvedValue(poll)
    vi.mocked(getMyPolls).mockResolvedValue([poll])

    renderPage()

    expect(await screen.findByRole('heading', { name: poll.title })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '투표 마감하기' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '투표 삭제하기' })).toBeInTheDocument()
  })

  it('내 투표 목록에 없는 코드면 마감/삭제 버튼이 보이지 않는다', async () => {
    vi.mocked(getPoll).mockResolvedValue(poll)
    vi.mocked(getMyPolls).mockResolvedValue([])

    renderPage()

    expect(await screen.findByRole('heading', { name: poll.title })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '투표 마감하기' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '투표 삭제하기' })).not.toBeInTheDocument()
  })

  it('내 투표 조회가 실패해도 투표 참여는 막지 않고 안내만 보여준다', async () => {
    vi.mocked(getPoll).mockResolvedValue(poll)
    vi.mocked(getMyPolls).mockRejectedValue(new ApiError(500, null, '서버 오류'))

    renderPage()

    expect(await screen.findByRole('heading', { name: poll.title })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '투표하기' })).toBeInTheDocument()
    expect(await screen.findByText('관리자 권한을 확인하지 못했습니다.')).toBeInTheDocument()
  })

  it('이미 투표한 코드면 투표 폼 대신 완료 안내가 보인다', async () => {
    vi.mocked(getPoll).mockResolvedValue(poll)
    vi.mocked(getMyPolls).mockResolvedValue([])
    markVoted(poll.code)

    renderPage()

    expect(await screen.findByRole('heading', { name: poll.title })).toBeInTheDocument()
    expect(screen.getByText('이미 투표를 완료했습니다.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '투표하기' })).not.toBeInTheDocument()
  })
})
