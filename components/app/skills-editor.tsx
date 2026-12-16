'use client'

import { SkillsField, type SkillValue } from '@/components/app/skills-field'
import { useAppStore } from '@/lib/data/store'
import { createId } from '@/lib/id'
import { skillsMatch } from '@/lib/skills'

/** Master-resume skills: adapts the persisted store to `SkillsField`. */
export function SkillsEditor() {
  const master = useAppStore((state) => state.master)
  const catalog = useAppStore((state) => state.skills)

  const nameOf = (skillId: string) =>
    catalog.find((skill) => skill.id === skillId)?.name ?? 'Unknown'

  const skills: SkillValue[] = master.skills.map((row) => ({
    id: row.id,
    name: nameOf(row.skillId),
    category: row.category,
  }))

  function add(names: string[], category?: string) {
    const state = useAppStore.getState()
    for (const raw of names) {
      const name = raw.trim()
      if (!name) continue
      const skill = state.ensureSkill(name)
      const existing = state.master.skills.find(
        (row) => row.skillId === skill.id,
      )
      if (existing) {
        if (category && existing.category !== category) {
          state.upsertResumeSkill({ ...existing, category })
        }
        continue
      }
      state.upsertResumeSkill({
        id: createId('rs'),
        resumeId: state.master.resume.id,
        skillId: skill.id,
        category: category || undefined,
        level: 'proficient',
        sortOrder: state.master.skills.length,
      })
    }
  }

  function remove(id: string) {
    useAppStore.getState().removeResumeSkill(id)
  }

  function renameCategory(from: string, to: string) {
    const state = useAppStore.getState()
    const next = to.trim() || undefined
    for (const row of state.master.skills) {
      if ((row.category?.trim() ?? '') === from) {
        state.upsertResumeSkill({ ...row, category: next })
      }
    }
  }

  const libraryOptions = catalog
    .filter((skill) => !skills.some((row) => skillsMatch(row.name, skill.name)))
    .map((skill) => ({ value: skill.name, label: skill.name }))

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
