import Link from 'next/link'

import { LogoMark } from '@/components/app/logo-mark'
import { cn } from '@/lib/utils'

/** The product lockup: mark + wordmark, shared across the app. */
export function Wordmark({
  href = '/',
  onClick,
  className,
}: {
  href?: string
  onClick?: () => void
  className?: string
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        'focus-visible:ring-ring inline-flex items-center gap-2 rounded font-bold tracking-[-0.06em] focus-visible:ring-2 focus-visible:outline-none',
        className,
      )}
    >
      <LogoMark className="size-6" />
      <span>
        seewe<span className="text-brand">.</span>
      </span>
    </Link>
  )
}
