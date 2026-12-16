'use client'

import { useMemo, useState } from 'react'
import { RotateCcw } from 'lucide-react'

import { DataList, DataListRow } from '@/components/app/data-list'
import { MonthYearPicker } from '@/components/app/date-picker'
import { Eyebrow } from '@/components/app/eyebrow'
import { Field, FieldGrid } from '@/components/app/field'
import { GapPanel } from '@/components/editor/gap-panel'
import { MarkdownEditor } from '@/components/app/markdown-editor'
import { PreviewAside } from '@/components/app/preview-aside'
import { RepeatableItem, RepeatableList } from '@/components/app/repeatable'
import { Section } from '@/components/app/section'
import { SegmentedControl } from '@/components/app/segmented-control'
import { SkillsField, type SkillValue } from '@/components/app/skills-field'
import { SortableList } from '@/components/app/sortable-list'
import { ToggleRow } from '@/components/app/toggle-row'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { DEFAULT_HEADER_FIELDS } from '@/lib/constants'
import { useAppStore } from '@/lib/data/store'
import { skillsMatch } from '@/lib/skills'
import {
  computeGaps,
  emptyRemoved,
  removeItem,
  restoreItem,
} from '@/lib/tailoring'
import type {
  HeaderFieldKey,
  RemovedItems,
  ResumeSectionKey,
  TailoredCertification,
  TailoredEducation,
  TailoredExperience,
  TailoredLanguage,
  TailoredProject,
  TailoredResumeData,
  TailoredSkill,
} from '@/lib/types'
import { cn } from '@/lib/utils'

const SECTION_TITLES: Record<ResumeSectionKey, string> = {
  summary: 'Summary',
  contact: 'Contact',
  experience: 'Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  languages: 'Languages',
}

type Pane = 'sections' | 'resume' | 'job'

const PANE_OPTIONS = [
  { label: 'Sections', value: 'sections' as const },
  { label: 'Resume', value: 'resume' as const },
  { label: 'Job', value: 'job' as const },
]

function experienceKey(item: TailoredExperience): string {
  return [
    item.title,
    item.company,
    item.location,
    item.startDate,
    item.endDate,
    item.current ? 'current' : '',
    item.description ?? '',
  ].join('#')
}

function educationKey(item: TailoredEducation): string {
  return [
    item.school,
    item.degree,
    item.field,
    item.startDate,
    item.endDate,
    item.gpa,
  ].join('#')
}

function projectKey(item: TailoredProject): string {
  return [
    item.name,
    item.link,
    item.description,
    item.techStack.join('|'),
  ].join('#')
}

function certificationKey(item: TailoredCertification): string {
  return [item.name, item.issuer, item.issuedDate, item.link].join('#')
}

function languageKey(item: TailoredLanguage): string {
  return [item.name, item.proficiency].join('#')
}

function stableIds<T>(items: T[], keyOf: (item: T) => string): Map<T, string> {
  const seen = new Map<string, number>()
  const ids = new Map<T, string>()
  items.forEach((item) => {
    const base = keyOf(item) || 'item'
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    ids.set(item, count === 0 ? base : `${base}#${count}`)
  })
  return ids
}

function replaceIn<T>(list: T[], item: T, patch: Partial<T>): T[] {
  const index = list.indexOf(item)
  if (index < 0) return list
  const next = list.slice()
  next[index] = { ...item, ...patch }
  return next
}

type RemovedRow =
  | { section: 'experience'; item: TailoredExperience }
  | { section: 'education'; item: TailoredEducation }
  | { section: 'skills'; item: TailoredSkill }
  | { section: 'projects'; item: TailoredProject }
  | { section: 'certifications'; item: TailoredCertification }
  | { section: 'languages'; item: TailoredLanguage }

function collectRemoved(removed: RemovedItems): RemovedRow[] {
  return [
    ...removed.experience.map((item): RemovedRow => ({
      section: 'experience',
      item,
    })),
    ...removed.education.map((item): RemovedRow => ({
      section: 'education',
      item,
    })),
    ...removed.skills.map((item): RemovedRow => ({ section: 'skills', item })),
    ...removed.projects.map((item): RemovedRow => ({
      section: 'projects',
      item,
    })),
    ...removed.certifications.map((item): RemovedRow => ({
      section: 'certifications',
      item,
    })),
    ...removed.languages.map((item): RemovedRow => ({
      section: 'languages',
      item,
    })),
  ]
}

function rowLabel(row: RemovedRow): string {
  switch (row.section) {
    case 'experience':
      return (
        [row.item.title, row.item.company].filter(Boolean).join(' · ') ||
        'Untitled role'
      )
    case 'education':
      return (
        [row.item.school, row.item.degree].filter(Boolean).join(' · ') ||
        'Untitled education'
      )
    case 'skills':
      return row.item.name || 'Untitled skill'
    case 'projects':
      return row.item.name || 'Untitled project'
    case 'certifications':
      return row.item.name || 'Untitled certification'
    case 'languages':
      return (
        [row.item.name, row.item.proficiency].filter(Boolean).join(' · ') ||
        'Untitled language'
      )
  }
}

function restoreRow(
  data: TailoredResumeData,
  row: RemovedRow,
): TailoredResumeData {
  switch (row.section) {
    case 'experience':
      return restoreItem(data, 'experience', row.item)
    case 'education':
      return restoreItem(data, 'education', row.item)
    case 'skills':
      return restoreItem(data, 'skills', row.item)
    case 'projects':
      return restoreItem(data, 'projects', row.item)
    case 'certifications':
      return restoreItem(data, 'certifications', row.item)
    case 'languages':
      return restoreItem(data, 'languages', row.item)
  }
}

export interface EditorJobSkill {
  name: string
  required: boolean
}

export function TailoringEditor({
  data,
  onChange,
  jd,
  jobSkills,
  className,
}: {
  data: TailoredResumeData
  onChange: (data: TailoredResumeData) => void
  jd?: string
  jobSkills: EditorJobSkill[]
  className?: string
}) {
  const master = useAppStore((state) => state.master)
  const catalog = useAppStore((state) => state.skills)
  const [pane, setPane] = useState<Pane>('resume')

  const gaps = useMemo(() => computeGaps(data, jobSkills), [data, jobSkills])

  const setData = (patch: Partial<TailoredResumeData>) =>
    onChange({ ...data, ...patch })

  const experienceIds = stableIds(data.experience, experienceKey)
  const educationIds = stableIds(data.education, educationKey)
  const projectIds = stableIds(data.projects, projectKey)
  const certificationIds = stableIds(data.certifications, certificationKey)
  const languageIds = stableIds(data.languages, languageKey)

  const removed = { ...emptyRemoved(), ...data.removed }
  const removedRows = collectRemoved(removed)
  const headerFields = { ...DEFAULT_HEADER_FIELDS, ...data.headerFields }

  function setHeaderField(key: HeaderFieldKey, value: boolean) {
    setData({ headerFields: { ...headerFields, [key]: value } })
  }

  const toggleVisibility = (key: ResumeSectionKey) =>
    setData({
      sectionVisibility: {
        ...data.sectionVisibility,
        [key]: data.sectionVisibility[key] === false,
      },
    })

  function addSkill(name: string, category?: string) {
    if (data.skills.some((s) => skillsMatch(s.name, name))) return
    const fromMaster = master.skills.find((row) => {
      const catalogSkill = catalog.find((s) => s.id === row.skillId)
      return catalogSkill && skillsMatch(catalogSkill.name, name)
    })
    onChange({
      ...data,
      skills: [
        ...data.skills,
        {
          name,
          category: category ?? fromMaster?.category,
          level: fromMaster?.level,
        },
      ],
      removed: {
        ...removed,
        skills: removed.skills.filter(
          (skill) => !skillsMatch(skill.name, name),
        ),
      },
    })
  }

  const skillValues: SkillValue[] = data.skills.map((skill) => ({
    id: skill.name,
    name: skill.name,
    category: skill.category,
  }))

  const libraryOptions = catalog
    .filter(
      (skill) => !data.skills.some((row) => skillsMatch(row.name, skill.name)),
    )
    .map((skill) => ({ value: skill.name, label: skill.name }))

  function renderEditable(key: ResumeSectionKey) {
    switch (key) {
      case 'summary':
        return (
          <MarkdownEditor
            aria-label="Summary"
            value={data.summary}
            rows={4}
            placeholder="A short paragraph tailored to this role."
            onChange={(summary) => setData({ summary })}
          />
        )

      case 'contact': {
        const contact = data.contact
        const set = (patch: Partial<typeof contact>) =>
          setData({ contact: { ...contact, ...patch } })
        return (
          <div className="space-y-5">
            <FieldGrid>
              <Field label="Full name">
                <Input
                  value={contact.fullName ?? ''}
                  onChange={(event) => set({ fullName: event.target.value })}
                />
              </Field>
              <Field label="Email">
                <Input
                  value={contact.email ?? ''}
                  onChange={(event) => set({ email: event.target.value })}
                />
              </Field>
              <Field label="Phone">
                <Input
                  value={contact.phone ?? ''}
                  onChange={(event) => set({ phone: event.target.value })}
                />
              </Field>
              <Field label="Location">
                <Input
                  value={contact.location ?? ''}
                  onChange={(event) => set({ location: event.target.value })}
                />
              </Field>
              <Field label="LinkedIn">
                <Input
                  value={contact.linkedin ?? ''}
                  onChange={(event) => set({ linkedin: event.target.value })}
                />
              </Field>
              <Field label="GitHub">
                <Input
                  value={contact.github ?? ''}
                  onChange={(event) => set({ github: event.target.value })}
                />
              </Field>
            </FieldGrid>
            <div className="border-border border-t pt-3">
              <Eyebrow>Show in the header</Eyebrow>
              <div className="mt-1 divide-y">
                <ToggleRow
                  label="Location"
                  checked={headerFields.location}
                  onCheckedChange={(value) => setHeaderField('location', value)}
                />
                <ToggleRow
                  label="Phone"
                  checked={headerFields.phone}
                  onCheckedChange={(value) => setHeaderField('phone', value)}
                />
                <ToggleRow
                  label="Email"
                  checked={headerFields.email}
                  onCheckedChange={(value) => setHeaderField('email', value)}
                />
                <ToggleRow
                  label="Links"
                  checked={headerFields.links}
                  onCheckedChange={(value) => setHeaderField('links', value)}
                />
              </div>
            </div>
          </div>
        )
      }

      case 'experience': {
        const missing = master.experience.filter(
          (m) =>
            !data.experience.some(
              (e) => e.company === m.company && e.title === m.title,
            ),
        )
        return (
          <RepeatableList
            items={data.experience}
            getId={(item) => experienceIds.get(item) ?? experienceKey(item)}
            onReorder={(items) => setData({ experience: items })}
            handleLabel="Reorder experience entry"
            emptyHint="No roles in this version yet."
            addLabel={missing.length ? 'Add experience from master' : undefined}
            onAdd={
              missing.length
                ? () =>
                    setData({
                      experience: [
                        ...data.experience,
                        ...missing.map((m) => ({
                          company: m.company,
                          title: m.title,
                          location: m.location,
                          startDate: m.startDate,
                          endDate: m.endDate,
                          current: m.current,
                          description: m.description,
                        })),
                      ],
                    })
                : undefined
            }
            renderItem={(item, handle) => {
              const set = (patch: Partial<TailoredExperience>) =>
                setData({ experience: replaceIn(data.experience, item, patch) })
              return (
                <RepeatableItem
                  handle={handle}
                  title={
                    [item.title || 'Untitled role', item.company]
                      .filter(Boolean)
                      .join(' · ') || 'Untitled role'
                  }
                  onRemove={() =>
                    onChange(removeItem(data, 'experience', item))
                  }
                >
                  <FieldGrid>
                    <Field label="Title">
                      <Input
                        value={item.title}
                        onChange={(event) => set({ title: event.target.value })}
                      />
                    </Field>
                    <Field label="Company">
                      <Input
                        value={item.company}
                        onChange={(event) =>
                          set({ company: event.target.value })
                        }
                      />
                    </Field>
                    <Field label="Start">
                      <MonthYearPicker
                        value={item.startDate}
                        placeholder="Start"
                        onChange={(value) => set({ startDate: value ?? '' })}
                      />
                    </Field>
                    <Field label="End">
                      <MonthYearPicker
                        disabled={item.current}
                        value={item.endDate}
                        placeholder="End"
                        onChange={(value) => set({ endDate: value ?? '' })}
                      />
                    </Field>
                  </FieldGrid>
                  <label className="flex items-center justify-between gap-4 py-1 text-sm">
                    <span>Current role</span>
                    <Switch
                      checked={item.current}
                      onCheckedChange={(checked) => set({ current: checked })}
                    />
                  </label>
                  <Field label="Description">
                    <MarkdownEditor
                      value={item.description ?? ''}
                      onChange={(description) => set({ description })}
                      rows={4}
                      placeholder="Describe the role. Start a line with - to make a bullet."
                    />
                  </Field>
                </RepeatableItem>
              )
            }}
          />
        )
      }

      case 'education': {
        const missing = master.education.filter(
          (m) => !data.education.some((e) => e.school === m.school),
        )
        return (
          <RepeatableList
            items={data.education}
            getId={(item) => educationIds.get(item) ?? educationKey(item)}
            onReorder={(items) => setData({ education: items })}
            handleLabel="Reorder education entry"
            emptyHint="No education in this version yet."
            addLabel={missing.length ? 'Add education from master' : undefined}
            onAdd={
              missing.length
                ? () =>
                    setData({
                      education: [
                        ...data.education,
                        ...missing.map((m) => ({
                          school: m.school,
                          degree: m.degree,
                          field: m.field,
                          startDate: m.startDate,
                          endDate: m.endDate,
                          gpa: m.gpa,
                        })),
                      ],
                    })
                : undefined
            }
            renderItem={(item, handle) => {
              const set = (patch: Partial<TailoredEducation>) =>
                setData({ education: replaceIn(data.education, item, patch) })
              return (
                <RepeatableItem
                  handle={handle}
                  title={item.school || 'Untitled education'}
                  onRemove={() => onChange(removeItem(data, 'education', item))}
                >
                  <FieldGrid>
                    <Field label="School">
                      <Input
                        value={item.school}
                        onChange={(event) =>
                          set({ school: event.target.value })
                        }
                      />
                    </Field>
                    <Field label="Degree">
                      <Input
                        value={item.degree ?? ''}
                        onChange={(event) =>
                          set({ degree: event.target.value })
                        }
                      />
                    </Field>
                  </FieldGrid>
                </RepeatableItem>
              )
            }}
          />
        )
      }

      case 'skills':
        return (
          <SkillsField
            skills={skillValues}
            libraryOptions={libraryOptions}
            onAdd={(names, category) => {
              for (const name of names) addSkill(name, category)
            }}
            onRemove={(id) => {
              const item = data.skills.find((skill) => skill.name === id)
              if (item) onChange(removeItem(data, 'skills', item))
            }}
            onRenameCategory={(from, to) =>
              setData({
                skills: data.skills.map((skill) =>
                  (skill.category?.trim() ?? '') === from
                    ? { ...skill, category: to.trim() || undefined }
                    : skill,
                ),
              })
            }
          />
        )

      case 'projects': {
        const missing = master.projects.filter(
          (m) => !data.projects.some((p) => p.name === m.name),
        )
        return (
          <RepeatableList
            items={data.projects}
            getId={(item) => projectIds.get(item) ?? projectKey(item)}
            onReorder={(items) => setData({ projects: items })}
            handleLabel="Reorder project"
            emptyHint="No projects in this version yet."
            addLabel={missing.length ? 'Add projects from master' : undefined}
            onAdd={
              missing.length
                ? () =>
                    setData({
                      projects: [
                        ...data.projects,
                        ...missing.map((m) => ({
                          name: m.name,
                          description: m.description,
                          techStack: [...m.techStack],
                          link: m.link,
                        })),
                      ],
                    })
                : undefined
            }
            renderItem={(item, handle) => {
              const set = (patch: Partial<TailoredProject>) =>
                setData({ projects: replaceIn(data.projects, item, patch) })
              return (
                <RepeatableItem
                  handle={handle}
                  title={item.name || 'Untitled project'}
                  onRemove={() => onChange(removeItem(data, 'projects', item))}
                >
                  <FieldGrid>
                    <Field label="Name">
                      <Input
                        value={item.name}
                        onChange={(event) => set({ name: event.target.value })}
                      />
                    </Field>
                    <Field label="Link">
                      <Input
                        value={item.link ?? ''}
                        onChange={(event) => set({ link: event.target.value })}
                      />
                    </Field>
                  </FieldGrid>
                </RepeatableItem>
              )
            }}
          />
        )
      }

      case 'certifications': {
        const missing = master.certifications.filter(
          (m) => !data.certifications.some((c) => c.name === m.name),
        )
        return (
          <RepeatableList
            items={data.certifications}
            getId={(item) =>
              certificationIds.get(item) ?? certificationKey(item)
            }
            onReorder={(items) => setData({ certifications: items })}
            handleLabel="Reorder certification"
            emptyHint="No certifications in this version yet."
            addLabel={
              missing.length ? 'Add certifications from master' : undefined
            }
            onAdd={
              missing.length
                ? () =>
                    setData({
                      certifications: [
                        ...data.certifications,
                        ...missing.map((m) => ({
                          name: m.name,
                          issuer: m.issuer,
                          issuedDate: m.issuedDate,
                          link: m.link,
                        })),
                      ],
                    })
                : undefined
            }
            renderItem={(item, handle) => {
              const set = (patch: Partial<TailoredCertification>) =>
                setData({
                  certifications: replaceIn(data.certifications, item, patch),
                })
              return (
                <RepeatableItem
                  handle={handle}
                  title={item.name || 'Untitled certification'}
                  onRemove={() =>
                    onChange(removeItem(data, 'certifications', item))
                  }
                >
                  <FieldGrid>
                    <Field label="Name">
                      <Input
                        value={item.name}
                        onChange={(event) => set({ name: event.target.value })}
                      />
                    </Field>
                    <Field label="Issuer">
                      <Input
                        value={item.issuer ?? ''}
                        onChange={(event) =>
                          set({ issuer: event.target.value })
                        }
                      />
                    </Field>
                  </FieldGrid>
                </RepeatableItem>
              )
            }}
          />
        )
      }

      case 'languages': {
        const missing = master.languages.filter(
          (m) => !data.languages.some((l) => l.name === m.name),
        )
        return (
          <RepeatableList
            items={data.languages}
            getId={(item) => languageIds.get(item) ?? languageKey(item)}
            onReorder={(items) => setData({ languages: items })}
            handleLabel="Reorder language"
            emptyHint="No languages in this version yet."
            addLabel={missing.length ? 'Add languages from master' : undefined}
            onAdd={
              missing.length
                ? () =>
                    setData({
                      languages: [
                        ...data.languages,
                        ...missing.map((m) => ({
                          name: m.name,
                          proficiency: m.proficiency,
                        })),
                      ],
                    })
                : undefined
            }
            renderItem={(item, handle) => {
              const set = (patch: Partial<TailoredLanguage>) =>
                setData({ languages: replaceIn(data.languages, item, patch) })
              return (
                <RepeatableItem
                  handle={handle}
                  title={item.name || 'Untitled language'}
                  onRemove={() => onChange(removeItem(data, 'languages', item))}
                >
                  <FieldGrid>
                    <Field label="Language">
                      <Input
                        value={item.name}
                        onChange={(event) => set({ name: event.target.value })}
                      />
                    </Field>
                    <Field label="Proficiency">
                      <Input
                        value={item.proficiency ?? ''}
                        onChange={(event) =>
                          set({ proficiency: event.target.value })
                        }
                      />
                    </Field>
                  </FieldGrid>
                </RepeatableItem>
              )
            }}
          />
        )
      }

      default:
        return null
    }
  }

  return (
    <div
      className={cn(
        'grid gap-8 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] xl:gap-10',
        className,
      )}
    >
      <div className="min-w-0 space-y-5">
        <SegmentedControl
          options={PANE_OPTIONS}
          value={pane}
          onChange={setPane}
          ariaLabel="Editor pane"
          className="w-full lg:hidden"
        />

        <div
          className={cn(pane === 'sections' ? 'block' : 'hidden', 'lg:block')}
        >
          <Section title="Master sections">
            <SortableList
              items={data.sectionOrder}
              getId={(key) => key}
              onReorder={(order) => setData({ sectionOrder: order })}
              className="divide-border divide-y"
              renderItem={(key, handle) => {
                const hidden = data.sectionVisibility[key] === false
                return (
                  <div className="flex items-center gap-2 py-2">
                    {handle}
                    <span
                      className={cn(
                        'flex-1 text-sm',
                        hidden && 'text-muted-foreground',
                      )}
                    >
                      {SECTION_TITLES[key]}
                    </span>
                    <Switch
                      checked={!hidden}
                      onCheckedChange={() => toggleVisibility(key)}
                      aria-label={`${hidden ? 'Show' : 'Hide'} ${SECTION_TITLES[key]}`}
                    />
                  </div>
                )
              }}
            />
          </Section>
        </div>

        <div
          className={cn(
            'space-y-5',
            pane === 'resume' ? 'block' : 'hidden',
            'lg:block',
          )}
        >
          <Section title="Headline" collapsible={false}>
            <div className="space-y-1">
              <Input
                aria-label="Headline"
                value={data.headline}
                onChange={(event) => setData({ headline: event.target.value })}
              />
              <ToggleRow
                label="Show headline in the header"
                checked={headerFields.headline}
                onCheckedChange={(value) => setHeaderField('headline', value)}
              />
            </div>
          </Section>

          {data.sectionOrder.map((key) => {
            if (data.sectionVisibility[key] === false) return null
            return (
              <Section key={key} title={SECTION_TITLES[key]}>
                {renderEditable(key)}
              </Section>
            )
          })}

          {removedRows.length > 0 ? (
            <Section
              title="Removed"
              description={`${removedRows.length} ${
                removedRows.length === 1 ? 'item' : 'items'
              } taken out of this version.`}
              collapsible={false}
            >
              <DataList>
                {removedRows.map((row, index) => (
                  <DataListRow key={`${row.section}-${index}`}>
                    <span className="text-destructive min-w-0 flex-1 truncate text-sm">
                      {rowLabel(row)}
                    </span>
                    <span className="text-muted-foreground text-2xs tracking-wide uppercase">
                      {SECTION_TITLES[row.section]}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => onChange(restoreRow(data, row))}
                    >
                      <RotateCcw className="size-3" /> Restore
                    </Button>
                  </DataListRow>
                ))}
              </DataList>
            </Section>
          ) : null}
        </div>

        <div
          className={cn(
            'space-y-5',
            pane === 'job' ? 'block' : 'hidden',
            'lg:block',
          )}
        >
          <Section title="Job description" collapsible={false}>
            {jd ? (
              <div className="bg-muted/40 max-h-80 overflow-y-auto rounded-lg p-4">
                <pre className="font-sans text-sm leading-relaxed whitespace-pre-wrap">
                  {jd}
                </pre>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">
                No job description attached.
              </p>
            )}
          </Section>

          <Section title="Skill gaps" collapsible={false}>
            <GapPanel
              missingRequired={gaps.missingRequired}
              missingOptional={gaps.missingOptional}
              notInJob={gaps.notInJob}
              onInsert={(name) => addSkill(name)}
            />
          </Section>
        </div>
      </div>

      <PreviewAside data={data} caption="Updates as you edit" />
    </div>
  )
}
