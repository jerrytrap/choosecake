const STORAGE_KEY_PREFIX = 'voted:'

export function hasVoted(code: string): boolean {
  return localStorage.getItem(STORAGE_KEY_PREFIX + code) === 'true'
}

export function markVoted(code: string): void {
  localStorage.setItem(STORAGE_KEY_PREFIX + code, 'true')
}
