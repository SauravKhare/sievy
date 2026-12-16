'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

import { Surface } from '@/components/app/surface'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

/**
 * A self-contained section card: header with an optional enable switch and
 * collapse control, then a body. Every section is its own surface, so content
 * is clearly separated and never nested inside another card.
 */
export function Section({
  id,
  title,
  description,
  enabled,
  onEnabledChange,
  collapsible = true,
  actions,
  children,
  className,
}: {
  id?: string
  title: string
  description?: string
  required?: boolean
  enabled?: boolean
  onEnabledChange?: (enabled: boolean) => void
  collapsible?: boolean
  actions?: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  const [expanded, setExpanded] = useState(true)
  const isOff = enabled === false
  const showBody = expanded && !isOff

  return (
    <Surface id={id} className={cn('scroll-mt-28 p-5 sm:p-6', className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[1.125rem] leading-snug font-semibold tracking-[-0.015em]">
              {title}
            </h2>
            {isOff ? (
              <span className="text-muted-foreground text-2xs font-mono tracking-[0.08em] uppercase">
                Hidden
              </span>
            ) : null}
          </div>
          {description ? (
            <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
              {description}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {actions}
          {onEnabledChange ? (
            <Switch
              checked={!isOff}
              onCheckedChange={onEnabledChange}
              aria-label={`${isOff ? 'Show' : 'Hide'} ${title}`}
            />
          ) : null}
          {collapsible ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={expanded ? `Collapse ${title}` : `Expand ${title}`}
              aria-expanded={expanded}
              onClick={() => setExpanded((value) => !value)}
            >
              <ChevronDown
                className={cn(
                  'size-3.5 transition-transform',
                  !expanded && '-rotate-90',
                )}
              />
            </Button>
          ) : null}
        </div>
      </div>

      {showBody && children ? <div className="mt-5">{children}</div> : null}
    </Surface>
  )
}
