'use client'

import { useId, useMemo, useState } from 'react'
import { Plus, X } from 'lucide-react'

import { Combobox } from '@/components/app/combobox'
import { Field } from '@/components/app/field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SUGGESTED_SKILL_CATEGORIES, splitSkillNames } from '@/lib/skills'
import { cn } from '@/lib/utils'

export interface SkillValue {
  id: string
  name: string
  category?: string
}

const UNCATEGORIZED = ''

function SkillChip({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <span className="bg-field border-line inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-xs">
      {name}
      <button
        type="button"
        aria-label={`Remove ${name}`}
        onClick={onRemove}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded-full focus-visible:ring-2 focus-visible:outline-none"
      >
        <X className="size-3" />
      </button>
    </span>
  )
}

function CategoryGroup({
  category,
  rows,
  onAdd,
  onRemove,
  onRename,
}: {
  category: string
  rows: SkillValue[]
  onAdd: (names: string[], category?: string) => void
  onRemove: (id: string) => void
  onRename: (from: string, to: string) => void
}) {
  const [name, setName] = useState(category)
  const [draft, setDraft] = useState('')

  function commitName() {
    if (name.trim() !== category) onRename(category, name)
  }

  function add() {
    const names = splitSkillNames(draft)
    if (!names.length) return
    onAdd(names, name.trim() || undefined)
    setDraft('')
  }

  return (
    <div className="border-line border-t pt-3 first:border-t-0 first:pt-0">
      <div className="flex items-center gap-2">
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          onBlur={commitName}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
          placeholder="Uncategorized"
          aria-label="Category name"
          className="h-7 max-w-52 border-0 bg-transparent px-1.5 text-xs font-medium shadow-none focus-visible:ring-0"
        />
        <span className="text-muted-foreground text-xs">{rows.length}</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {rows.map((skill) => (
          <SkillChip
            key={skill.id}
            name={skill.name}
            onRemove={() => onRemove(skill.id)}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') add()
          }}
          placeholder="Add skills to this category"
          className="h-7"
        />
        <Button type="button" variant="ghost" size="xs" onClick={add}>
          <Plus className="size-3" /> Add
        </Button>
      </div>
    </div>
  )
}

/**
 * Presentational skills editor shared by the master resume and the tailoring
 * editor: grouped chips, bulk add, and an optional reuse library.
 */
export function SkillsField({
  skills,
  onAdd,
  onRemove,
  onRenameCategory,
  libraryOptions,
  className,
}: {
  skills: SkillValue[]
  onAdd: (names: string[], category?: string) => void
  onRemove: (id: string) => void
  onRenameCategory: (from: string, to: string) => void
  libraryOptions?: { value: string; label: string }[]
  className?: string
}) {
  const datalistId = useId()
  const [bulk, setBulk] = useState('')
  const [category, setCategory] = useState('')

  const groups = useMemo(() => {
    const map = new Map<string, SkillValue[]>()
    for (const skill of skills) {
      const key = skill.category?.trim() ?? UNCATEGORIZED
      map.set(key, [...(map.get(key) ?? []), skill])
    }
    return [...map.entries()].sort(([a], [b]) => {
      if (a === b) return 0
      if (a === UNCATEGORIZED) return -1
      if (b === UNCATEGORIZED) return 1
      return a.localeCompare(b)
    })
  }, [skills])

  function addBulk() {
    const names = splitSkillNames(bulk)
    if (!names.length) return
    onAdd(names, category.trim() || undefined)
    setBulk('')
  }

  return (
    <div className={cn('space-y-4', className)}>
      {groups.length ? (
        <div className="space-y-3">
          {groups.map(([key, rows]) => (
            <CategoryGroup
              key={key || '__uncategorized__'}
              category={key}
              rows={rows}
              onAdd={onAdd}
              onRemove={onRemove}
              onRename={onRenameCategory}
            />
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">
          No skills yet. Add the ones you want on your resume, grouped by
          category if you like.
        </p>
      )}

      <div className="flex flex-wrap items-end gap-x-5 gap-y-4">
        <div className="min-w-56 flex-1">
          <Field label="Add skills">
            <Input
              value={bulk}
              onChange={(event) => setBulk(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  addBulk()
                }
              }}
              placeholder="React, TypeScript, PostgreSQL"
            />
          </Field>
        </div>
        <div className="w-44">
          <Field label="Category">
            <Input
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              list={datalistId}
              placeholder="Optional"
            />
          </Field>
        </div>
        <Button type="button" variant="outline" onClick={addBulk}>
          <Plus className="size-4" /> Add
        </Button>
      </div>

      {libraryOptions?.length ? (
        <div className="max-w-xs">
          <Combobox
            options={libraryOptions}
            onSelect={(name) => onAdd([name], category.trim() || undefined)}
            onCreate={(name) => onAdd([name], category.trim() || undefined)}
            placeholder="Add from your library"
            searchPlaceholder="Search skills..."
            createLabel="Add"
          />
        </div>
      ) : null}

      <datalist id={datalistId}>
        {SUGGESTED_SKILL_CATEGORIES.map((entry) => (
          <option key={entry} value={entry} />
        ))}
      </datalist>
    </div>
  )
}
