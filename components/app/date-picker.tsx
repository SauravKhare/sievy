'use client'

import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react'

import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { formatDate, formatMonth } from '@/lib/format'
import { cn } from '@/lib/utils'

const MONTHS = Array.from({ length: 12 }, (_, index) =>
  new Intl.DateTimeFormat('en-US', { month: 'short' }).format(
    new Date(2000, index, 1),
  ),
)

const triggerClass =
  'border-input focus-visible:border-ring focus-visible:ring-ring/35 disabled:bg-input/50 flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-card/60 px-3 text-left text-sm outline-none focus-visible:ring-3 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50'

function parseMonth(value?: string): { year: number; month: number } | null {
  if (!value) return null
  const [year, month] = value.split('-').map(Number)
  if (!year || !month) return null
  return { year, month: month - 1 }
}

export function MonthYearPicker({
  value,
  onChange,
  placeholder = 'Select date',
  disabled,
  id,
  className,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
}: {
  value?: string
  onChange: (value: string | undefined) => void
  placeholder?: string
  disabled?: boolean
  id?: string
  className?: string
  'aria-label'?: string
  'aria-describedby'?: string
}) {
  const parsed = parseMonth(value)
  const [open, setOpen] = useState(false)
  const [viewYear, setViewYear] = useState(
    () => parsed?.year ?? new Date().getFullYear(),
  )

  function selectMonth(month: number) {
    onChange(`${viewYear}-${String(month + 1).padStart(2, '0')}`)
    setOpen(false)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setViewYear(parsed?.year ?? new Date().getFullYear())
      }}
    >
      <PopoverTrigger
        id={id}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        disabled={disabled}
        className={cn(triggerClass, className)}
      >
        <span className={cn('truncate', !value && 'text-muted-foreground')}>
          {value ? formatMonth(value) : placeholder}
        </span>
        <CalendarDays className="text-muted-foreground size-4 shrink-0" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64">
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            aria-label="Previous year"
            onClick={() => setViewYear((year) => year - 1)}
            className="hover:bg-muted focus-visible:ring-ring inline-flex size-7 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:outline-none"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="text-sm font-medium">{viewYear}</span>
          <button
            type="button"
            aria-label="Next year"
            onClick={() => setViewYear((year) => year + 1)}
            className="hover:bg-muted focus-visible:ring-ring inline-flex size-7 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:outline-none"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <div className="mt-1 grid grid-cols-3 gap-1">
          {MONTHS.map((label, index) => {
            const selected =
              parsed?.year === viewYear && parsed?.month === index
            return (
              <button
                key={label}
                type="button"
                aria-pressed={selected}
                onClick={() => selectMonth(index)}
                className={cn(
                  'hover:bg-muted focus-visible:ring-ring rounded-md py-1.5 text-sm focus-visible:ring-2 focus-visible:outline-none',
                  selected &&
                    'bg-primary text-primary-foreground hover:bg-primary',
                )}
              >
                {label}
              </button>
            )
          })}
        </div>
        {value ? (
          <button
            type="button"
            onClick={() => {
              onChange(undefined)
              setOpen(false)
            }}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring mt-1 flex items-center gap-1 rounded px-1 py-1 text-xs focus-visible:ring-2 focus-visible:outline-none"
          >
            <X className="size-3" /> Clear
          </button>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}

export function DatePicker({
  value,
  onChange,
  placeholder = 'Select date',
  disabled,
  id,
  className,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
}: {
  value?: string
  onChange: (value: string | undefined) => void
  placeholder?: string
  disabled?: boolean
  id?: string
  className?: string
  'aria-label'?: string
  'aria-describedby'?: string
}) {
  const [open, setOpen] = useState(false)
  const selected = value ? new Date(`${value}T00:00:00`) : undefined

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id={id}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        disabled={disabled}
        className={cn(triggerClass, className)}
      >
        <span className={cn('truncate', !value && 'text-muted-foreground')}>
          {value ? formatDate(value) : placeholder}
        </span>
        <CalendarDays className="text-muted-foreground size-4 shrink-0" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-3">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          captionLayout="dropdown"
          startMonth={new Date(1970, 0)}
          endMonth={new Date(new Date().getFullYear() + 5, 11)}
          onSelect={(date) => {
            if (!date) {
              onChange(undefined)
            } else {
              const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
              onChange(iso)
            }
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
