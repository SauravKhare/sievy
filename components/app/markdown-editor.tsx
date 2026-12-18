'use client'

import { useRef } from 'react'
import { Bold, Italic, Link2, List, ListOrdered, Underline } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

/**
 * Lightweight markdown editor: a toolbar that writes the constrained subset,
 * over a plain textarea. The whole-resume preview shows the rendered result.
 */
export function MarkdownEditor({
  value,
  onChange,
  placeholder,
  rows = 5,
  className,
  id,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
  className?: string
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
}) {
  const ref = useRef<HTMLTextAreaElement>(null)

  function surround(before: string, after: string, sample: string) {
    const el = ref.current
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = value.slice(start, end) || sample
    const next =
      value.slice(0, start) + before + selected + after + value.slice(end)
    onChange(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(
        start + before.length,
        start + before.length + selected.length,
      )
    })
  }

  function applyList(ordered: boolean) {
    const el = ref.current
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    const lineStart = value.lastIndexOf('\n', start - 1) + 1
    const nextBreak = value.indexOf('\n', end)
    const lineEnd = nextBreak === -1 ? value.length : nextBreak
    const block = value.slice(lineStart, lineEnd)
    const prefixed = block
      .split('\n')
      .map((line, index) =>
        line.trim() ? (ordered ? `${index + 1}. ${line}` : `- ${line}`) : line,
      )
      .join('\n')
    onChange(value.slice(0, lineStart) + prefixed + value.slice(lineEnd))
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(lineStart, lineStart + prefixed.length)
    })
  }

  return (
    <div
      className={cn(
        'bg-field border-input focus-within:border-ring focus-within:ring-ring-soft rounded-lg border transition-colors focus-within:ring-3',
        className,
      )}
    >
      <div className="border-line flex flex-wrap items-center gap-0.5 border-b p-1.5">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Bold"
          onClick={() => surround('**', '**', 'bold text')}
        >
          <Bold className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Italic"
          onClick={() => surround('*', '*', 'italic text')}
        >
          <Italic className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Underline"
          onClick={() => surround('__', '__', 'underlined text')}
        >
          <Underline className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Link"
          onClick={() => surround('[', '](https://)', 'link text')}
        >
          <Link2 className="size-4" />
        </Button>
        <span className="bg-border mx-1 h-4 w-px" />
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Bulleted list"
          onClick={() => applyList(false)}
        >
          <List className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Numbered list"
          onClick={() => applyList(true)}
        >
          <ListOrdered className="size-4" />
        </Button>
      </div>
      <Textarea
        ref={ref}
        id={id}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-24 rounded-none rounded-b-lg border-0 bg-transparent shadow-none focus-visible:ring-0 md:text-base"
      />
    </div>
  )
}
