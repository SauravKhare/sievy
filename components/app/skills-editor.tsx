'use client'

import { SkillsField, type SkillValue } from '@/components/app/skills-field'
import { createId } from '@/lib/id'
import { SKILL_SUGGESTIONS } from '@/lib/skills-catalog'
import { skillsMatch } from '@/lib/skills'
import type { MasterResumeData } from '@/lib/types'

export function SkillsEditor({
  skills: skillRows,
  onChange,
}: {
  skills: MasterResumeData['skills']
  onChange: (updater: (current: MasterResumeData) => MasterResumeData) => void
}) {
  const skills: SkillValue[] = skillRows.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
  }))

  function add(names: string[], category?: string) {
    const newNames = names.map((name) => name.trim()).filter(Boolean)
    if (!newNames.length) return
    onChange((current) => {
      const next = current.skills.slice()
      for (const name of newNames) {
        const existing = next.find((row) => skillsMatch(row.name, name))
        if (existing) {
          if (category && existing.category !== category) {
            const index = next.indexOf(existing)
            next[index] = { ...existing, category }
          }
          continue
        }
        next.push({
          id: createId(),
          resumeId: current.resume.id,
          name,
          normalized: name.toLowerCase(),
          category: category || undefined,
          level: 'proficient',
          sortOrder: next.length,
        })
      }
      return { ...current, skills: next }
    })
  }

  function remove(id: string) {
    onChange((current) => ({
      ...current,
      skills: current.skills.filter((row) => row.id !== id),
    }))
  }

  function renameCategory(from: string, to: string) {
    const next = to.trim() || undefined
    onChange((current) => ({
      ...current,
      skills: current.skills.map((row) =>
        (row.category?.trim() ?? '') === from
          ? { ...row, category: next }
          : row,
      ),
    }))
  }

  const libraryOptions = SKILL_SUGGESTIONS.filter(
    (name) => !skills.some((row) => skillsMatch(row.name, name)),
  ).map((name) => ({ value: name, label: name }))

  return (
    <SkillsField
      skills={skills}
      onAdd={add}
      onRemove={remove}
      onRenameCategory={renameCategory}
      libraryOptions={libraryOptions}
    />
  )
}
