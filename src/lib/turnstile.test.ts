import { afterEach, describe, expect, it } from 'vitest'
import { loadTurnstile } from './turnstile'

function getLoadedScript(): HTMLScriptElement {
  const script = document.head.querySelector<HTMLScriptElement>(
    'script[src*="challenges.cloudflare.com/turnstile"]',
  )
  if (!script) {
    throw new Error('turnstile script not found')
  }
  return script
}

describe('loadTurnstile', () => {
  afterEach(() => {
    delete window.turnstile
    delete window.__onTurnstileLoad
    document.head.querySelectorAll('script[src*="turnstile"]').forEach((el) => el.remove())
  })

  it('스크립트 로드가 실패하면 다음 호출에서 다시 시도한다', async () => {
    const firstAttempt = loadTurnstile()
    getLoadedScript().onerror?.(new Event('error'))
    await expect(firstAttempt).rejects.toThrow()
    expect(document.head.querySelector('script[src*="turnstile"]')).not.toBeInTheDocument()

    const secondAttempt = loadTurnstile()
    const fakeApi = { render: () => 'id', reset: () => {}, remove: () => {} }
    window.turnstile = fakeApi
    window.__onTurnstileLoad?.()

    await expect(secondAttempt).resolves.toBe(fakeApi)
  })
})
