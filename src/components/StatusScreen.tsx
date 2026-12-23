import type { ReactNode } from 'react'
import AppHeader from './AppHeader'

interface StatusScreenProps {
  message: string
  children?: ReactNode
}

export default function StatusScreen({ message, children }: StatusScreenProps) {
  return (
    <div className="flex min-h-screen flex-col bg-tint">
      <AppHeader />
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <p className="text-lg text-muted">{message}</p>
        {children}
      </main>
    </div>
  )
}

export function RetryButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-11 rounded-2xl border-[1.5px] border-line bg-white px-5 font-display text-brand hover:bg-track"
    >
      다시 시도
    </button>
  )
}
