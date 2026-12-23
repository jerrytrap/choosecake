import type { ErrorCode } from './types'

const BASE_URL = import.meta.env.VITE_API_URL

export class ApiError extends Error {
  status: number
  code: ErrorCode | null

  constructor(status: number, code: ErrorCode | null, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function buildApiUrl(path: string): string {
  return `${BASE_URL}/api${path}`
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(buildApiUrl(path), {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })

  if (res.ok) {
    if (res.status === 204) {
      return undefined as T
    }
    return (await res.json()) as T
  }

  let code: ErrorCode | null = null
  let message = `요청이 실패했습니다. (${res.status})`
  try {
    const body = await res.json()
    if (typeof body?.code === 'string') {
      code = body.code
      message = body.message ?? message
    }
  } catch {
    // Spring 기본 에러 응답(code 필드 없음) 또는 본문 없음 → 상태 코드만으로 처리
  }
  throw new ApiError(res.status, code, message)
}
