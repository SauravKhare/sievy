'use client'

import { cn } from '@/lib/utils'

/** A compact on/off chip, used for inline visibility toggles. */
export function ToggleChip({
  label,
  checked,
  onCheckedChange,
  className,
}: {
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  className?: string
}) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'focus-visible:ring-ring focus-visible:ring-offset-background rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
        checked
          ? 'bg-brand-soft text-brand border-transparent'
          : 'text-muted-foreground hover:bg-hover border-line',
        className,
      )}
    >
      {label}
    </button>
  )
}
