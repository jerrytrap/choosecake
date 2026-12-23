export interface PollOption {
  id: number
  content: string
}

export interface PollResultOption extends PollOption {
  voteCount: number
}

export interface PollResponse {
  code: string
  title: string
  options: PollOption[]
  closeAt: string | null
  closed: boolean
}

export interface PollResultResponse {
  code: string
  title: string
  totalVotes: number
  options: PollResultOption[]
  closed: boolean
}

export interface CreatePollRequest {
  title: string
  options: string[]
  closeAt?: string | null
  turnstileToken: string
}

export type ErrorCode =
  | 'INVALID_REQUEST'
  | 'OPTION_NOT_IN_POLL'
  | 'INVALID_ADMIN_TOKEN'
  | 'POLL_NOT_FOUND'
  | 'ALREADY_VOTED'
  | 'POLL_ALREADY_CLOSED'
  | 'ALREADY_HAS_ACTIVE_POLL'
