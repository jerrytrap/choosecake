import { request } from './client'
import type {
  CreatePollRequest,
  PollCreateResponse,
  PollResponse,
  PollResultResponse,
} from './types'

export function createPoll(payload: CreatePollRequest) {
  return request<PollCreateResponse>('/polls', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getPoll(code: string) {
  return request<PollResponse>(`/polls/${code}`)
}

export function vote(code: string, optionId: number, voterToken: string) {
  return request<void>(`/polls/${code}/votes`, {
    method: 'POST',
    headers: { 'X-Voter-Token': voterToken },
    body: JSON.stringify({ optionId }),
  })
}

export function closePoll(code: string, adminToken: string) {
  return request<void>(`/polls/${code}/close`, {
    method: 'POST',
    headers: { 'X-Admin-Token': adminToken },
  })
}

export function getResults(code: string) {
  return request<PollResultResponse>(`/polls/${code}/results`)
}
