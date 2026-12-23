interface LogoMarkProps {
  size?: number
  className?: string
}

export function LogoMark({ size = 36, className }: LogoMarkProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 200 200"
      className={`flex-none ${className ?? ''}`}
    >
      <path d="M100 100 L100.0 22.0 A78 78 0 0 1 174.2 124.1 Z" fill="#1565C0" />
      <path d="M100 100 L174.2 124.1 A78 78 0 0 1 100.0 178.0 Z" fill="#1E88E5" />
      <path d="M100 100 L100.0 178.0 A78 78 0 0 1 31.6 137.6 Z" fill="#42A5F5" />
      <path d="M100 100 L31.6 137.6 A78 78 0 0 1 25.8 75.9 Z" fill="#90CAF9" />
      <path
        d="M100 100 L25.8 75.9 A78 78 0 0 1 100.0 22.0 Z"
        fill="#0D3B8C"
        transform="translate(-5.9 -8.1)"
      />
      {/* 구분선은 조각을 빼기 전 경계에 그대로 둔다. 빠진 조각 쪽 틈이 더 넓어 보이게 하려는 의도다. */}
      <g stroke="#fff" strokeWidth={3}>
        <line x1="100" y1="100" x2="100.0" y2="22.0" />
        <line x1="100" y1="100" x2="174.2" y2="124.1" />
        <line x1="100" y1="100" x2="100.0" y2="178.0" />
        <line x1="100" y1="100" x2="31.6" y2="137.6" />
        <line x1="100" y1="100" x2="25.8" y2="75.9" />
      </g>
    </svg>
  )
}

interface LogoProps {
  size?: 'sm' | 'md'
}

export default function Logo({ size = 'md' }: LogoProps) {
  const small = size === 'sm'
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={small ? 28 : 36} />
      <span
        className={`font-logo leading-none font-bold text-brand ${small ? 'text-xl' : 'text-2xl'}`}
      >
        choose<span className="text-accent">cake</span>
      </span>
    </span>
  )
}
