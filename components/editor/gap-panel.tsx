'use client'

import { Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

function GapRow({
  name,
  label,
  required,
  onInsert,
}: {
  name: string
  label: string
  required: boolean
  onInsert: (name: string) => void
}) {
  return (
    <li
      className={cn(
        'flex items-center gap-2 rounded-lg border px-3 py-2.5',
        required
          ? 'border-destructive-line bg-destructive-soft'
          : 'border-line bg-subtle',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'size-1.5 rounded-full',
          required ? 'bg-destructive' : 'bg-subtle-foreground',
        )}
      />
      <span className="min-w-0 flex-1 truncate font-mono text-xs">{name}</span>
      <span
        className={cn(
          'text-2xs font-mono font-medium tracking-[0.08em] uppercase',
          required ? 'text-destructive' : 'text-muted-foreground',
        )}
      >
        {label}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        onClick={() => onInsert(name)}
      >
        <Plus className="size-3" /> Insert
      </Button>
    </li>
  )
}

export function GapPanel({
  missingRequired,
  missingOptional,
  notInJob,
  onInsert,
  className,
}: {
  missingRequired: string[]
  missingOptional: string[]
  notInJob: string[]
  onInsert: (name: string) => void
  className?: string
}) {
  const missing = missingRequired.length + missingOptional.length

  return (
    <div className={cn('space-y-5', className)}>
      <div>
        <p className="text-sm font-medium">Missing from your resume</p>
        {missing === 0 ? (
          <p className="text-muted-foreground mt-2 text-sm">
            Every job skill is covered.
          </p>
        ) : (
          <ul className="mt-2 space-y-1">
            {missingRequired.map((name) => (
              <GapRow
                key={name}
                name={name}
                label="Required"
                required
                onInsert={onInsert}
              />
            ))}
            {missingOptional.map((name) => (
              <GapRow
                key={name}
                name={name}
                label="Optional"
                required={false}
                onInsert={onInsert}
              />
            ))}
          </ul>
        )}
      </div>

      <div>
        <p className="text-sm font-medium">Not in this job</p>
        {notInJob.length === 0 ? (
          <p className="text-muted-foreground mt-2 text-sm">No extra skills.</p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {notInJob.map((name) => (
              <li
                key={name}
                className="text-muted-foreground rounded-full border px-2.5 py-1 font-mono text-xs"
              >
                {name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
