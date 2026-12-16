'use client'

import { Plus, Trash2 } from 'lucide-react'

import { SortableList } from '@/components/app/sortable-list'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** A drag-reorderable list of repeated entries, divided by hairlines. */
export function RepeatableList<T>({
  items,
  getId,
  onReorder,
  renderItem,
  addLabel,
  onAdd,
  emptyHint,
  handleLabel,
  className,
}: {
  items: T[]
  getId: (item: T) => string
  onReorder: (items: T[]) => void
  renderItem: (item: T, handle: React.ReactNode) => React.ReactNode
  addLabel?: string
  onAdd?: () => void
  emptyHint?: string
  handleLabel?: string
  className?: string
}) {
  return (
    <div className={cn('space-y-2', className)}>
      {items.length ? (
        <SortableList
          items={items}
          getId={getId}
          onReorder={onReorder}
          renderItem={renderItem}
          handleLabel={handleLabel}
          className="divide-border divide-y"
        />
      ) : emptyHint ? (
        <p className="text-muted-foreground text-sm">{emptyHint}</p>
      ) : null}
      {addLabel && onAdd ? (
        <AddItemButton label={addLabel} onClick={onAdd} />
      ) : null}
    </div>
  )
}

/** One repeated entry: drag handle, title, remove, and its fields. */
export function RepeatableItem({
  handle,
  title,
  onRemove,
  children,
}: {
  handle: React.ReactNode
  title: string
  onRemove: () => void
  children: React.ReactNode
}) {
  return (
    <div className="py-4">
      <div className="flex items-center gap-2">
        {handle}
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {title}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Remove ${title}`}
          onClick={onRemove}
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
      <div className="mt-3 space-y-3">{children}</div>
    </div>
  )
}

/** A quiet text action for adding an entry. */
export function AddItemButton({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="text-muted-foreground hover:text-foreground -ml-2"
      onClick={onClick}
    >
      <Plus className="size-3.5" /> {label}
    </Button>
  )
}
