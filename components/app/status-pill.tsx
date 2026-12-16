import {
  STATUS_DOT_CLASS,
  STATUS_LABELS,
  STATUS_TINT_CLASS,
} from '@/lib/constants'
import type { ApplicationStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

export function StatusPill({
  status,
  className,
}: {
  status: ApplicationStatus
  className?: string
}) {
  return (
    <span
      data-slot="status-pill"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-none font-medium whitespace-nowrap',
        STATUS_TINT_CLASS[status],
        className,
      )}
    >
      <span
        aria-hidden
        className={cn('size-1.5 rounded-full', STATUS_DOT_CLASS[status])}
      />
      {STATUS_LABELS[status]}
    </span>
  )
}
