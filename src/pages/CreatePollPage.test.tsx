import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { createPoll, getMyPolls } from '../api/polls'
import { loadTurnstile } from '../lib/turnstile'
import CreatePollPage from './CreatePollPage'

vi.mock('../api/polls', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/polls')>()
  return {
    ...actual,
    getMyPolls: vi.fn(),
    createPoll: vi.fn(),
  }
})

vi.mock('../lib/turnstile', () => ({
  loadTurnstile: vi.fn().mockResolvedValue({
    render: (_container: HTMLElement, options: { callback: (token: string) => void }) => {
      options.callback('test-token')
      return 'widget-id'
    },
    reset: vi.fn(),
    remove: vi.fn(),
  }),
}))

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

  it('내 투표가 있으면 대시보드/화면 바로가기 버튼이 보인다', async () => {
    vi.mocked(getMyPolls).mockResolvedValue([
      { code: '123456', title: '점심 뭐 먹지?', options: [], closeAt: null, closed: false },
    ])

    renderPage()

    expect(await screen.findByRole('heading', { name: '내 투표' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '대시보드' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '화면 띄우기' })).toBeInTheDocument()
  })

  it('자동 마감 프리셋에는 사용 안 함이 없고 기본값은 5분이다', async () => {
    vi.mocked(getMyPolls).mockResolvedValue([])

    renderPage()

    await screen.findByLabelText('질문')
    expect(screen.queryByRole('button', { name: '사용 안 함' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '5분' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('프리셋을 고르지 않고 제출하면 5분 뒤 시각으로 closeAt을 계산해 보낸다', async () => {
    const user = userEvent.setup()
    vi.mocked(getMyPolls).mockResolvedValue([])
    vi.mocked(createPoll).mockResolvedValue({
      code: '123456',
      title: '점심 뭐 먹지?',
      options: [],
      closeAt: null,
      closed: false,
    })

    renderPage()

    await user.type(await screen.findByLabelText('질문'), '점심 뭐 먹지?')
    const optionInputs = screen.getAllByPlaceholderText(/선택지 \d/)
    await user.type(optionInputs[0], '한식')
    await user.type(optionInputs[1], '중식')
    const before = Date.now()
    await user.click(screen.getByRole('button', { name: '투표 만들기' }))
    const after = Date.now()

    await waitFor(() => {
      expect(createPoll).toHaveBeenCalled()
    })
    const call = vi.mocked(createPoll).mock.calls[0]?.[0]
    expect(call).toMatchObject({
      title: '점심 뭐 먹지?',
      options: ['한식', '중식'],
      turnstileToken: 'test-token',
    })
    const closeAtMs = new Date(call!.closeAt!).getTime()
    expect(closeAtMs).toBeGreaterThanOrEqual(before + 5 * 60_000 - 1000)
    expect(closeAtMs).toBeLessThanOrEqual(after + 5 * 60_000)
  })

  it('5분 프리셋을 고르면 5분 뒤 시각으로 closeAt을 계산해 보낸다', async () => {
    const user = userEvent.setup()
    vi.mocked(getMyPolls).mockResolvedValue([])
    vi.mocked(createPoll).mockResolvedValue({
      code: '123456',
      title: '점심 뭐 먹지?',
      options: [],
      closeAt: null,
      closed: false,
    })

    renderPage()

    await user.type(await screen.findByLabelText('질문'), '점심 뭐 먹지?')
    const optionInputs = screen.getAllByPlaceholderText(/선택지 \d/)
    await user.type(optionInputs[0], '한식')
    await user.type(optionInputs[1], '중식')
    await user.click(screen.getByRole('button', { name: '5분' }))
    const before = Date.now()
    await user.click(screen.getByRole('button', { name: '투표 만들기' }))
    const after = Date.now()

    await waitFor(() => {
      expect(createPoll).toHaveBeenCalled()
    })
    const closeAt = vi.mocked(createPoll).mock.calls[0]?.[0].closeAt
    expect(closeAt).not.toBeNull()
    const closeAtMs = new Date(closeAt!).getTime()
    expect(closeAtMs).toBeGreaterThanOrEqual(before + 5 * 60_000 - 1000)
    expect(closeAtMs).toBeLessThanOrEqual(after + 5 * 60_000)
  })

  it.each([
    { hours: '1', minutes: '30', total: 90 },
    { hours: '6', minutes: '', total: 360 },
    { hours: '', minutes: '45', total: 45 },
  ])(
    '직접 지정한 $hours시간 $minutes분을 합쳐 closeAt을 계산해 보낸다',
    async ({ hours, minutes, total }) => {
      const user = userEvent.setup()
      vi.mocked(getMyPolls).mockResolvedValue([])
      vi.mocked(createPoll).mockResolvedValue({
        code: '123456',
        title: '점심 뭐 먹지?',
        options: [],
        closeAt: null,
        closed: false,
      })

      renderPage()

      await user.type(await screen.findByLabelText('질문'), '점심 뭐 먹지?')
      const optionInputs = screen.getAllByPlaceholderText(/선택지 \d/)
      await user.type(optionInputs[0], '한식')
      await user.type(optionInputs[1], '중식')
      await user.click(screen.getByRole('button', { name: '직접 지정' }))
      if (hours) {
        await user.type(screen.getByLabelText('마감까지 남은 시간'), hours)
      }
      if (minutes) {
        await user.type(screen.getByLabelText('마감까지 남은 분'), minutes)
      }
      const before = Date.now()
      await user.click(screen.getByRole('button', { name: '투표 만들기' }))
      const after = Date.now()

      await waitFor(() => {
        expect(createPoll).toHaveBeenCalled()
      })
      const closeAtMs = new Date(vi.mocked(createPoll).mock.calls[0]![0].closeAt!).getTime()
      expect(closeAtMs).toBeGreaterThanOrEqual(before + total * 60_000 - 1000)
      expect(closeAtMs).toBeLessThanOrEqual(after + total * 60_000)
    },
  )

  it('직접 지정 시 범위를 벗어나면 에러 메시지를 보여준다', async () => {
    const user = userEvent.setup()
    vi.mocked(getMyPolls).mockResolvedValue([])

    renderPage()

    await user.type(await screen.findByLabelText('질문'), '점심 뭐 먹지?')
    const optionInputs = screen.getAllByPlaceholderText(/선택지 \d/)
    await user.type(optionInputs[0], '한식')
    await user.type(optionInputs[1], '중식')
    await user.click(screen.getByRole('button', { name: '직접 지정' }))
    await user.type(screen.getByLabelText('마감까지 남은 시간'), '6')
    await user.type(screen.getByLabelText('마감까지 남은 분'), '1')
    await user.click(screen.getByRole('button', { name: '투표 만들기' }))

    expect(
      await screen.findByText('마감 시간은 1분 이상 6시간 이내로 설정해주세요.'),
    ).toBeInTheDocument()
    expect(createPoll).not.toHaveBeenCalled()
  })

  it('보안 인증을 완료하지 않으면 생성 요청을 보내지 않는다', async () => {
    const user = userEvent.setup()
    vi.mocked(getMyPolls).mockResolvedValue([])
    vi.mocked(loadTurnstile).mockResolvedValueOnce({
      render: vi.fn().mockReturnValue('widget-id'),
      reset: vi.fn(),
      remove: vi.fn(),
    })

    renderPage()

    await user.type(await screen.findByLabelText('질문'), '점심 뭐 먹지?')
    const optionInputs = screen.getAllByPlaceholderText(/선택지 \d/)
    await user.type(optionInputs[0], '한식')
    await user.type(optionInputs[1], '중식')
    await user.click(screen.getByRole('button', { name: '투표 만들기' }))

    expect(await screen.findByText('보안 인증을 완료해주세요.')).toBeInTheDocument()
    expect(createPoll).not.toHaveBeenCalled()
  })
})
