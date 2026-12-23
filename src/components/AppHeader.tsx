import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Logo from './Logo'

interface AppHeaderProps {
  compact?: boolean
  children?: ReactNode
}

export default function AppHeader({ compact = false, children }: AppHeaderProps) {
  return (
    <header className="border-b border-line bg-white">
      <div
        className={`mx-auto flex w-full items-center justify-between gap-4 ${
          compact ? 'h-15 px-5' : 'h-18 max-w-280 px-6'
        }`}
      >
        <Link to="/" className="no-underline">
          <Logo size={compact ? 'sm' : 'md'} />
        </Link>
        {children}
      </div>
    </header>
  )
}
