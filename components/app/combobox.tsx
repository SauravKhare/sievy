'use client'

import { useCallback, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronsUpDown, Plus, Search } from 'lucide-react'

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { controlHeight, controlSurface } from '@/components/ui/control-styles'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export interface ComboboxOption {
  value: string
  label: string
}

type Choice =
  | {
      key: string
      kind: 'option'
      value: string
      label: string
    }
  | {
      key: string
      kind: 'create'
      value: string
      label: string
    }

/**
 * Searchable single-select with optional free-text creation. Selection is
 * fully controlled: keyboard navigation, pointer clicks, and the typed
 * "create" row all resolve to one explicit choice, so dynamic lists behave
 * the same for every caller.
 */
export function Combobox({
  options,
  value,
  onSelect,
  onCreate,
  placeholder = 'Select…',
  searchPlaceholder = 'Search…',
  emptyText = 'No matches.',
  createLabel = 'Create',
  id,
  className,
  'aria-describedby': ariaDescribedBy,
}: {
  options: ComboboxOption[]
  value?: string
  onSelect: (value: string) => void
  onCreate?: (query: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  createLabel?: string
  id?: string
  className?: string
  'aria-describedby'?: string
}) {
  const listboxId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const selected = options.find((option) => option.value === value)
  const hasValue = Boolean(value)
  const displayLabel = hasValue
    ? (selected?.label ?? (value as string))
    : placeholder

  function handleOpenChange(next: boolean) {
    setOpen(next)
    setQuery('')
    setActiveIndex(0)
  }

  const buildChoices = useCallback(
    (rawQuery: string): Choice[] => {
      const trimmed = rawQuery.trim()
      const lower = trimmed.toLowerCase()
      const exact =
        trimmed.length > 0 &&
        options.some((option) => option.label.toLowerCase() === lower)
      const matches = trimmed
        ? options.filter((option) => option.label.toLowerCase().includes(lower))
        : options

      if (trimmed) {
        matches.sort(
          (a, b) =>
            Number(b.label.toLowerCase() === lower) -
            Number(a.label.toLowerCase() === lower),
        )
      }

      const next: Choice[] = matches.map((option) => ({
        key: `option:${option.value}`,
        kind: 'option',
        value: option.value,
        label: option.label,
      }))

      if (onCreate && trimmed.length > 0 && !exact) {
        next.push({
          key: '__create__',
          kind: 'create',
          value: trimmed,
          label: `${createLabel} “${trimmed}”`,
        })
      }
      return next
    },
    [createLabel, onCreate, options],
  )

  const choices = useMemo(() => buildChoices(query), [buildChoices, query])

  function preferredIndex(list: Choice[], rawQuery: string): number {
    if (list.length === 0) return -1
    const lower = rawQuery.trim().toLowerCase()
    if (!lower) return 0
    const exact = list.findIndex(
      (choice) =>
        choice.kind === 'option' && choice.label.toLowerCase() === lower,
    )
    if (exact >= 0) return exact
    const firstExisting = list.findIndex((choice) => choice.kind === 'option')
    if (firstExisting >= 0) return firstExisting
    return 0
  }

  const safeIndex =
    choices.length === 0 ? -1 : Math.min(activeIndex, choices.length - 1)
  const activeChoice = safeIndex >= 0 ? choices[safeIndex] : undefined

  const choose = useCallback(
    (choice: Choice) => {
      if (choice.kind === 'option') {
        onSelect(choice.value)
      } else {
        onCreate?.(choice.value)
      }
      setOpen(false)
      setQuery('')
      setActiveIndex(0)
    },
    [onCreate, onSelect],
  )

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (choices.length === 0) return
      const step = event.key === 'ArrowDown' ? 1 : -1
      const current = safeIndex < 0 ? 0 : safeIndex
      setActiveIndex((current + step + choices.length) % choices.length)
      return
    }
    if (event.key === 'Enter') {
      if (activeChoice) {
        event.preventDefault()
        choose(activeChoice)
      }
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      handleOpenChange(false)
    }
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        id={id}
        aria-describedby={ariaDescribedBy}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          controlSurface,
          controlHeight,
          'flex items-center justify-between gap-2 text-left',
          className,
        )}
      >
        <span className={cn('truncate', !hasValue && 'text-muted-foreground')}>
          {displayLabel}
        </span>
        <ChevronsUpDown className="text-muted-foreground size-4 shrink-0" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={4}
        initialFocus={inputRef}
        className="shadow-lift w-(--anchor-width) gap-0 overflow-hidden rounded-xl p-0"
      >
        <div className="border-line border-b p-2.5">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            />
            <Input
              ref={inputRef}
              role="combobox"
              aria-expanded={open}
              aria-controls={listboxId}
              aria-autocomplete="list"
              aria-activedescendant={
                activeChoice
                  ? `${listboxId}-${choices.indexOf(activeChoice)}`
                  : undefined
              }
              aria-label={searchPlaceholder}
              autoComplete="off"
              spellCheck={false}
              value={query}
              placeholder={searchPlaceholder}
              onChange={(event) => {
                const nextQuery = event.target.value
                setQuery(nextQuery)
                setActiveIndex(
                  preferredIndex(buildChoices(nextQuery), nextQuery),
                )
              }}
              onKeyDown={onInputKeyDown}
              className="pl-9"
            />
          </div>
        </div>
        <ul
          id={listboxId}
          role="listbox"
          aria-label={searchPlaceholder}
          className="max-h-72 overflow-y-auto p-2"
        >
          {choices.length === 0 ? (
            <li className="text-muted-foreground px-3 py-6 text-center text-sm">
              {emptyText}
            </li>
          ) : (
            choices.map((choice, index) => {
              const isActive = index === safeIndex
              const isSelected =
                choice.kind === 'option' && choice.value === value
              return (
                <li
                  key={choice.key}
                  id={`${listboxId}-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(choice)}
                  className={cn(
                    'flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                    isActive
                      ? 'bg-hover text-foreground'
                      : 'text-ink-soft hover:bg-subtle',
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {choice.kind === 'create' ? (
                      <Plus
                        aria-hidden="true"
                        className="text-brand size-4 shrink-0"
                      />
                    ) : null}
                    <span className="truncate">{choice.label}</span>
                  </span>
                  {isSelected ? (
                    <Check
                      aria-hidden="true"
                      className="text-brand size-4 shrink-0"
                    />
                  ) : null}
                </li>
              )
            })
          )}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
