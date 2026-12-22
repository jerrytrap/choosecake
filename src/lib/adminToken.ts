const STORAGE_KEY_PREFIX = 'adminToken:'

export function saveAdminToken(code: string, adminToken: string): void {
  localStorage.setItem(STORAGE_KEY_PREFIX + code, adminToken)
}

export function getAdminToken(code: string): string | null {
  return localStorage.getItem(STORAGE_KEY_PREFIX + code)
}
