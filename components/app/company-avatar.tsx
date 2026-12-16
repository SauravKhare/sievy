import { cn } from '@/lib/utils'

function hueFromName(name: string): number {
  let hash = 0
  for (let index = 0; index < name.length; index++) {
    hash = name.charCodeAt(index) + ((hash << 5) - hash)
  }
  return Math.abs(hash) % 360
}

function initials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || '?'
  )
}

/** A deterministic, colourful initials avatar for a company or person. */
export function CompanyAvatar({
  name,
  size = 'md',
  className,
}: {
  name: string
  size?: 'sm' | 'md'
  className?: string
}) {
  const hue = hueFromName(name)
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg font-semibold text-white',
        size === 'sm' ? 'text-2xs size-7' : 'size-9 text-xs',
        className,
      )}
      style={{ backgroundColor: `hsl(${hue} 52% 42%)` }}
    >
      {initials(name)}
    </span>
  )
}
