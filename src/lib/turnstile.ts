export interface TurnstileRenderOptions {
  sitekey: string
  callback: (token: string) => void
  'expired-callback'?: () => void
  'error-callback'?: () => void
}

export interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string
  reset: (widgetId?: string) => void
  remove: (widgetId?: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
    __onTurnstileLoad?: () => void
  }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js'

let loadPromise: Promise<TurnstileApi> | null = null

export function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) {
    return Promise.resolve(window.turnstile)
  }
  if (!loadPromise) {
    loadPromise = new Promise((resolve, reject) => {
      window.__onTurnstileLoad = () => {
        if (window.turnstile) {
          resolve(window.turnstile)
        } else {
          reject(new Error('Turnstile를 초기화하지 못했습니다.'))
        }
      }
      const script = document.createElement('script')
      script.src = `${SCRIPT_URL}?onload=__onTurnstileLoad`
      script.async = true
      script.defer = true
      script.onerror = () => reject(new Error('Turnstile 스크립트를 불러오지 못했습니다.'))
      document.head.appendChild(script)
    })
  }
  return loadPromise
}
