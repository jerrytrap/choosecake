import { buildApiUrl, request } from './client'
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

export function subscribeToResultsStream(
  code: string,
  onResult: (result: PollResultResponse) => void,
  onError: () => void,
): () => void {
  const eventSource = new EventSource(buildApiUrl(`/polls/${code}/results/stream`), {
    withCredentials: true,
  })

  eventSource.addEventListener('result', (event) => {
    const result = JSON.parse((event as MessageEvent<string>).data) as PollResultResponse
    onResult(result)
    if (result.closed) {
      eventSource.close()
    }
  })

  eventSource.onerror = () => {
    onError()
  }

  return () => eventSource.close()
}
