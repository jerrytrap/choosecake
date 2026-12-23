const STORAGE_KEY_PREFIX = 'screenShowResults:'

export function getShowResultsStorageKey(code: string): string {
  return STORAGE_KEY_PREFIX + code
}

export function getShowResultsOnScreen(code: string): boolean {
  return localStorage.getItem(getShowResultsStorageKey(code)) === 'true'
}

export function setShowResultsOnScreen(code: string, value: boolean): void {
  localStorage.setItem(getShowResultsStorageKey(code), String(value))
}
