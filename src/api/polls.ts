import { request } from './client'
import type { CreatePollRequest, PollResponse, PollResultResponse } from './types'

export function createPoll(payload: CreatePollRequest) {
  return request<PollResponse>('/polls', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getPoll(code: string) {
  return request<PollResponse>(`/polls/${code}`)
}

export function vote(code: string, optionId: number) {
  return request<void>(`/polls/${code}/votes`, {
    method: 'POST',
    body: JSON.stringify({ optionId }),
  })
}

export function closePoll(code: string) {
  return request<void>(`/polls/${code}/close`, {
    method: 'POST',
  })
}

export function deletePoll(code: string) {
  return request<void>(`/polls/${code}`, {
    method: 'DELETE',
  })
}

export function getMyPolls() {
  return request<PollResponse[]>('/polls/mine')
}

export function getResults(code: string) {
  return request<PollResultResponse>(`/polls/${code}/results`)
}
