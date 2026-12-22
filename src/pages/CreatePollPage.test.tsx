import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { getMyPolls } from '../api/polls'
import CreatePollPage from './CreatePollPage'

vi.mock('../api/polls', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/polls')>()
  return {
    ...actual,
    getMyPolls: vi.fn(),
  }
})

function renderPage() {
  const queryClient = new QueryClient()
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/']}>
        <CreatePollPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('CreatePollPage', () => {
  it('내 투표 조회가 실패하면 생성 폼 대신 에러와 재시도 버튼을 보여준다', async () => {
    vi.mocked(getMyPolls).mockRejectedValue(new ApiError(500, null, '서버 오류'))

    renderPage()

    expect(await screen.findByText('내 투표 정보를 확인하지 못했습니다.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '다시 시도' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '투표 만들기' })).not.toBeInTheDocument()
  })
})
