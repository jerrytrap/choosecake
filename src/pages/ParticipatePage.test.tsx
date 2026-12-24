import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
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
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/123456']}>
        <Routes>
          <Route path="/:code" element={<ParticipatePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return queryClient
}

describe('ParticipatePage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(getPoll).mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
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

  it('마감 시간이 있으면 남은 시간이 1초마다 줄어든다', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    vi.mocked(getPoll).mockResolvedValue({
      ...poll,
      closeAt: new Date(Date.now() + 90_000).toISOString(),
    })

    renderPage()

    expect(await screen.findByText('1분 30초 남음')).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.getByText('1분 29초 남음')).toBeInTheDocument()
  })

  it('보는 중에 마감 시간이 지나면 마감 안내로 바뀌고 투표 정보를 다시 불러온다', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    vi.mocked(getPoll).mockResolvedValue({
      ...poll,
      closeAt: new Date(Date.now() + 2000).toISOString(),
    })

    renderPage()

    expect(await screen.findByRole('button', { name: '투표하기' })).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByText('마감된 투표예요')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '투표하기' })).not.toBeInTheDocument()
    expect(getPoll).toHaveBeenCalledTimes(2)
  })

  it('처음부터 투표를 불러오지 못하면 오류와 재시도 버튼을 보여준다', async () => {
    vi.mocked(getPoll).mockRejectedValue(new Error('network'))

    renderPage()

    expect(await screen.findByText('투표 정보를 불러오지 못했습니다.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '다시 시도' })).toBeInTheDocument()
  })

  it('이미 불러온 투표는 재조회에 실패해도 보던 화면을 유지한다', async () => {
    vi.mocked(getPoll).mockResolvedValueOnce(poll).mockRejectedValue(new Error('network'))

    const queryClient = renderPage()
    await screen.findByRole('button', { name: '투표하기' })
    await act(async () => {
      await queryClient.refetchQueries({ queryKey: ['poll', poll.code] })
      await new Promise((resolve) => setTimeout(resolve, 20))
    })

    expect(queryClient.getQueryState(['poll', poll.code])?.status).toBe('error')
    expect(screen.getByRole('button', { name: '투표하기' })).toBeInTheDocument()
    expect(screen.queryByText('투표 정보를 불러오지 못했습니다.')).not.toBeInTheDocument()
  })

  it('보는 중에 투표가 삭제되면 재조회 후 없는 투표라고 알려준다', async () => {
    vi.mocked(getPoll)
      .mockResolvedValueOnce(poll)
      .mockRejectedValue(new ApiError(404, 'POLL_NOT_FOUND', '투표를 찾을 수 없습니다.'))

    const queryClient = renderPage()
    await screen.findByRole('button', { name: '투표하기' })
    await act(async () => {
      await queryClient.refetchQueries({ queryKey: ['poll', poll.code] })
    })

    expect(await screen.findByText('존재하지 않는 투표 코드입니다.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '투표하기' })).not.toBeInTheDocument()
  })
})
