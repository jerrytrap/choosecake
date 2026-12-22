import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { getMyPolls } from './api/polls'
import App from './App'

vi.mock('./api/polls', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./api/polls')>()
  return {
    ...actual,
    getMyPolls: vi.fn().mockResolvedValue([]),
  }
})

function renderApp() {
  const queryClient = new QueryClient()
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('App', () => {
  it('내 투표가 없으면 투표 생성 화면이 렌더링된다', async () => {
    renderApp()
    expect(await screen.findByRole('heading', { name: '투표 만들기' })).toBeInTheDocument()
  })

  it('내 투표가 있으면 투표 생성 폼 대신 내 투표 목록이 렌더링된다', async () => {
    vi.mocked(getMyPolls).mockResolvedValueOnce([
      { code: '123456', title: '점심 뭐 먹지?', options: [], closeAt: null, closed: false },
    ])
    renderApp()
    expect(await screen.findByRole('heading', { name: '내 투표' })).toBeInTheDocument()
    expect(screen.getByText('점심 뭐 먹지?')).toBeInTheDocument()
  })
})
