import { cn } from '@/lib/utils'

const AVATAR_COLORS = [
  'bg-avatar-ochre',
  'bg-avatar-olive',
  'bg-avatar-clay',
  'bg-avatar-slate',
  'bg-avatar-plum',
  'bg-avatar-teal',
] as const

function colorFromName(name: string): string {
  let hash = 0
  for (let index = 0; index < name.length; index++) {
    hash = name.charCodeAt(index) + ((hash << 5) - hash)
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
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

/** A deterministic initials avatar drawn from the muted avatar palette. */
export function CompanyAvatar({
  name,
  size = 'md',
  className,
}: {
  name: string
  size?: 'sm' | 'md'
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'text-resume-paper inline-flex shrink-0 items-center justify-center rounded-lg font-semibold',
        colorFromName(name),
        size === 'sm' ? 'text-2xs size-7' : 'size-9 text-xs',
        className,
      )}
    >
      {initials(name)}
    </span>
  )
}
