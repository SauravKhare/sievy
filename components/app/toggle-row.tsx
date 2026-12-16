'use client'

import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

/** An inline show/hide row for a single resume header field. */
export function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
  className,
}: {
  label: string
  description?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  className?: string
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center justify-between gap-4 py-2',
        className,
      )}
    >
      <span className="min-w-0">
        <span className="block text-sm">{label}</span>
        {description ? (
          <span className="text-muted-foreground block text-xs">
            {description}
          </span>
        ) : null}
      </span>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </label>
  )
}
