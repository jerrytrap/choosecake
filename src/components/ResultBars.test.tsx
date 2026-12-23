import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ResultBars from './ResultBars'

describe('ResultBars', () => {
  it('기본값은 전달된 선택지 순서를 그대로 보여주고, 생성 순서 번호를 붙인다', () => {
    render(
      <ResultBars
        label="결과"
        totalVotes={6}
        options={[
          { id: 1, content: '한식', voteCount: 1 },
          { id: 2, content: '중식', voteCount: 3 },
          { id: 3, content: '일식', voteCount: 2 },
        ]}
      />,
    )

    const items = screen.getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining('1한식'),
      expect.stringContaining('2중식'),
      expect.stringContaining('3일식'),
    ])
  })

  it('sortByVotes가 true면 득표 수가 많은 순서로 정렬하되, 원래 번호는 유지한다', () => {
    render(
      <ResultBars
        label="결과"
        totalVotes={6}
        sortByVotes
        options={[
          { id: 1, content: '한식', voteCount: 1 },
          { id: 2, content: '중식', voteCount: 3 },
          { id: 3, content: '일식', voteCount: 2 },
        ]}
      />,
    )

    const items = screen.getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining('2중식'),
      expect.stringContaining('3일식'),
      expect.stringContaining('1한식'),
    ])
  })

  it('sortByVotes가 true여도 동점이면 원래 순서를 유지한다', () => {
    render(
      <ResultBars
        label="결과"
        totalVotes={2}
        sortByVotes
        options={[
          { id: 1, content: '한식', voteCount: 1 },
          { id: 2, content: '중식', voteCount: 1 },
        ]}
      />,
    )

    const items = screen.getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining('1한식'),
      expect.stringContaining('2중식'),
    ])
  })
})
