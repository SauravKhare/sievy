'use client'

import { useState } from 'react'
import { GripVertical } from 'lucide-react'

import { cn } from '@/lib/utils'

/** A drag-and-keyboard reorderable list. */
export function SortableList<T>({
  items,
  getId,
  onReorder,
  renderItem,
  handleLabel = 'Reorder item',
  className,
}: {
  items: T[]
  getId: (item: T) => string
  onReorder: (items: T[]) => void
  renderItem: (item: T, handle: React.ReactNode) => React.ReactNode
  handleLabel?: string
  className?: string
}) {
  const [dragId, setDragId] = useState<string | null>(null)

  function moveByIndex(from: number, to: number) {
    if (from < 0 || to < 0 || to >= items.length) return
    const next = items.slice()
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onReorder(next)
  }

  function moveOver(overId: string) {
    if (!dragId || dragId === overId) return
    const from = items.findIndex((item) => getId(item) === dragId)
    const to = items.findIndex((item) => getId(item) === overId)
    moveByIndex(from, to)
  }

  return (
    <div className={className}>
      {items.map((item, index) => {
        const id = getId(item)
        const handle = (
          <button
            type="button"
            draggable
            aria-label={handleLabel}
            onDragStart={() => setDragId(id)}
            onDragEnd={() => setDragId(null)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowUp') {
                event.preventDefault()
                moveByIndex(index, index - 1)
              } else if (event.key === 'ArrowDown') {
                event.preventDefault()
                moveByIndex(index, index + 1)
              }
            }}
            className={cn(
              'text-muted-foreground hover:text-foreground focus-visible:ring-ring cursor-grab rounded p-1 focus-visible:ring-2 focus-visible:outline-none active:cursor-grabbing',
              dragId === id && 'opacity-50',
            )}
          >
            <GripVertical className="size-3.5" aria-hidden />
          </button>
        )
        return (
          <div
            key={id}
            onDragOver={(event) => {
              event.preventDefault()
              moveOver(id)
            }}
            onDrop={() => setDragId(null)}
          >
            {renderItem(item, handle)}
          </div>
        )
      })}
    </div>
  )
}
