'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FileUp } from 'lucide-react'

import { MonthYearPicker } from '@/components/app/date-picker'
import { PageHeading } from '@/components/app/page-heading'
import { Field, FieldGrid } from '@/components/app/field'
import { MarkdownEditor } from '@/components/app/markdown-editor'
import { PreviewAside } from '@/components/app/preview-aside'
import { RepeatableItem, RepeatableList } from '@/components/app/repeatable'
import { Section } from '@/components/app/section'
import { SkillsEditor } from '@/components/app/skills-editor'
import { ToggleChip } from '@/components/app/toggle-chip'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  DEFAULT_HEADER_FIELDS,
  DEFAULT_SECTION_VISIBILITY,
} from '@/lib/constants'
import { useSessionUser } from '@/components/auth/session-provider'
import { useMasterAutosave } from '@/lib/client/use-master-autosave'
import { createId } from '@/lib/id'
import { tailoredFromMaster } from '@/lib/tailoring'
import type {
  Certification,
  Education,
  Experience,
  HeaderFieldKey,
  Language,
  MasterResumeData,
  MasterResumeSnapshot,
  MasterSection,
  Project,
  ResumeSectionKey,
} from '@/lib/types'
import { cn } from '@/lib/utils'

type SectionKey = 'headline' | ResumeSectionKey

const SECTIONS: {
  key: SectionKey
  label: string
  description: string
  required?: boolean
  toggle?: boolean
}[] = [
  {
    key: 'headline',
    label: 'Headline',
    description: 'A one-line positioning statement.',
  },
  {
    key: 'contact',
    label: 'Contact',
    description: 'How a recruiter reaches you.',
  },
  {
    key: 'summary',
    label: 'Summary',
    description: 'A short paragraph on who you are and what you do.',
    toggle: true,
  },
  {
    key: 'experience',
    label: 'Experience',
    description: 'Show the work that makes you a strong candidate.',
    required: true,
    toggle: true,
  },
  {
    key: 'education',
    label: 'Education',
    description: 'Your academic background.',
    required: true,
    toggle: true,
  },
  {
    key: 'skills',
    label: 'Skills',
    description: 'The tools and strengths you want surfaced.',
    required: true,
    toggle: true,
  },
  {
    key: 'projects',
    label: 'Projects',
    description: 'Selected work beyond your day job.',
    toggle: true,
  },
  {
    key: 'certifications',
    label: 'Certifications',
    description: 'Credentials that back up your skills.',
    toggle: true,
  },
  {
    key: 'languages',
    label: 'Languages',
    description: 'Languages you speak and your level.',
    toggle: true,
  },
]

function hasText(...values: (string | undefined | null)[]): boolean {
  return values.some((value) => (value ?? '').trim().length > 0)
}

function sectionComplete(key: SectionKey, master: MasterResumeData): boolean {
  switch (key) {
    case 'headline':
      return master.resume.headline.trim().length > 0
    case 'contact':
      return Boolean(master.resume.contact.fullName?.trim())
    case 'summary':
      return master.resume.summary.trim().length > 0
    case 'experience':
      return master.experience.some((item) => hasText(item.title, item.company))
    case 'education':
      return master.education.some((item) => hasText(item.school, item.degree))
    case 'skills':
      return master.skills.some((item) => hasText(item.name))
    case 'projects':
      return master.projects.some((item) => hasText(item.name))
    case 'certifications':
      return master.certifications.some((item) => hasText(item.name))
    case 'languages':
      return master.languages.some((item) => hasText(item.name))
    default:
      return false
  }
}

export function MasterEditor({ initial }: { initial: MasterResumeSnapshot }) {
  const user = useSessionUser()
  const {
    data: master,
    status,
    serverSnapshot,
    update,
    retry,
    loadServer,
    overwriteWithServer,
  } = useMasterAutosave(user.id, initial)
  const [active, setActive] = useState<SectionKey>('headline')

  const previewData = tailoredFromMaster(master)
  const headerFields = {
    ...DEFAULT_HEADER_FIELDS,
    ...master.resume.headerFields,
  }
  const visibility = {
    ...DEFAULT_SECTION_VISIBILITY,
    ...master.resume.sectionVisibility,
  }

  function goTo(section: SectionKey) {
    setActive(section)
    document.getElementById(`section-${section}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  function updateResume(patch: Partial<MasterResumeData['resume']>) {
    update((current) => ({
      ...current,
      resume: {
        ...current.resume,
        ...patch,
        updatedAt: new Date().toISOString(),
      },
    }))
  }

  function setHeaderField(key: HeaderFieldKey, value: boolean) {
    updateResume({ headerFields: { ...headerFields, [key]: value } })
  }

  function setSectionEnabled(key: ResumeSectionKey, value: boolean) {
    updateResume({ sectionVisibility: { ...visibility, [key]: value } })
  }

  type ListKey =
    'experience' | 'education' | 'projects' | 'certifications' | 'languages'
  function upsertItem<K extends ListKey>(
    key: K,
    item: MasterResumeData[K][number],
  ) {
    update((current) => {
      const list = current[key] as Array<{ id: string }>
      const next = list.some((entry) => entry.id === item.id)
        ? list.map((entry) => (entry.id === item.id ? item : entry))
        : [...list, item]
      return { ...current, [key]: next } as MasterResumeData
    })
  }

  function removeItem(key: ListKey, id: string) {
    update(
      (current) =>
        ({
          ...current,
          [key]: (current[key] as Array<{ id: string }>).filter(
            (entry) => entry.id !== id,
          ),
        }) as MasterResumeData,
    )
  }

  function reorderMaster(section: MasterSection, orderedIds: string[]) {
    update((current) => {
      const list = current[section] as unknown as Array<{
        id: string
        sortOrder: number
      }>
      const byId = new Map(list.map((entry) => [entry.id, entry]))
      const next = orderedIds
        .map((id, index) => {
          const entry = byId.get(id)
          return entry ? { ...entry, sortOrder: index } : null
        })
        .filter((entry): entry is { id: string; sortOrder: number } =>
          Boolean(entry),
        )
      return { ...current, [section]: next } as MasterResumeData
    })
  }

  function newExperience(): Experience {
    return {
      id: createId(),
      resumeId: master.resume.id,
      company: '',
      title: '',
      location: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
      sortOrder: master.experience.length,
    }
  }

  function newEducation(): Education {
    return {
      id: createId(),
      resumeId: master.resume.id,
      school: '',
      degree: '',
      field: '',
      startDate: '',
      endDate: '',
      sortOrder: master.education.length,
    }
  }

  function newProject(): Project {
    return {
      id: createId(),
      resumeId: master.resume.id,
      name: '',
      description: '',
      techStack: [],
      link: '',
      sortOrder: master.projects.length,
    }
  }

  function newCertification(): Certification {
    return {
      id: createId(),
      resumeId: master.resume.id,
      name: '',
      issuer: '',
      issuedDate: '',
      link: '',
      sortOrder: master.certifications.length,
    }
  }

  function newLanguage(): Language {
    return {
      id: createId(),
      resumeId: master.resume.id,
      name: '',
      proficiency: '',
      sortOrder: master.languages.length,
    }
  }

  function renderBody(key: SectionKey) {
    switch (key) {
      case 'headline':
        return (
          <div className="space-y-1">
            <Input
              aria-label="Headline"
              value={master.resume.headline}
              placeholder="Senior Frontend Engineer"
              onChange={(event) =>
                updateResume({ headline: event.target.value })
              }
            />
            <div className="flex items-center gap-2 pt-1">
              <span className="text-muted-foreground text-xs">
                Show in header
              </span>
              <ToggleChip
                label="Headline"
                checked={headerFields.headline}
                onCheckedChange={(value) => setHeaderField('headline', value)}
              />
            </div>
          </div>
        )

      case 'summary':
        return (
          <MarkdownEditor
            aria-label="Summary"
            value={master.resume.summary}
            rows={5}
            placeholder="A short paragraph on who you are and what you do."
            onChange={(summary) => updateResume({ summary })}
          />
        )

      case 'contact': {
        const contact = master.resume.contact
        const set = (patch: Partial<typeof contact>) =>
          updateResume({ contact: { ...contact, ...patch } })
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
                  type="email"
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
              <Field label="Website" className="sm:col-span-2">
                <Input
                  value={contact.website ?? ''}
                  onChange={(event) => set({ website: event.target.value })}
                />
              </Field>
            </FieldGrid>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground text-xs">
                Show in header
              </span>
              <ToggleChip
                label="Location"
                checked={headerFields.location}
                onCheckedChange={(value) => setHeaderField('location', value)}
              />
              <ToggleChip
                label="Phone"
                checked={headerFields.phone}
                onCheckedChange={(value) => setHeaderField('phone', value)}
              />
              <ToggleChip
                label="Email"
                checked={headerFields.email}
                onCheckedChange={(value) => setHeaderField('email', value)}
              />
              <ToggleChip
                label="Links"
                checked={headerFields.links}
                onCheckedChange={(value) => setHeaderField('links', value)}
              />
            </div>
          </div>
        )
      }

      case 'experience':
        return (
          <RepeatableList
            items={master.experience}
            getId={(item) => item.id}
            onReorder={(items) =>
              reorderMaster(
                'experience',
                items.map((item) => item.id),
              )
            }
            addLabel="Add experience"
            onAdd={() => upsertItem('experience', newExperience())}
            emptyHint="No roles yet. Add the work that makes you a strong candidate."
            renderItem={(item, handle) => (
              <RepeatableItem
                handle={handle}
                title={item.title || 'New role'}
                onRemove={() => removeItem('experience', item.id)}
              >
                <FieldGrid>
                  <Field label="Title">
                    <Input
                      value={item.title}
                      onChange={(event) =>
                        upsertItem('experience', {
                          ...item,
                          title: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Company">
                    <Input
                      value={item.company}
                      onChange={(event) =>
                        upsertItem('experience', {
                          ...item,
                          company: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Start">
                    <MonthYearPicker
                      value={item.startDate}
                      placeholder="Start"
                      onChange={(value) =>
                        upsertItem('experience', {
                          ...item,
                          startDate: value ?? '',
                        })
                      }
                    />
                  </Field>
                  <Field label="End">
                    <MonthYearPicker
                      disabled={item.current}
                      value={item.endDate}
                      placeholder="End"
                      onChange={(value) =>
                        upsertItem('experience', {
                          ...item,
                          endDate: value ?? '',
                        })
                      }
                    />
                  </Field>
                  <Field label="Location" className="sm:col-span-2">
                    <Input
                      value={item.location ?? ''}
                      onChange={(event) =>
                        upsertItem('experience', {
                          ...item,
                          location: event.target.value,
                        })
                      }
                    />
                  </Field>
                </FieldGrid>
                <label className="flex items-center justify-between gap-4 py-1 text-sm">
                  <span>I currently work here</span>
                  <Switch
                    checked={item.current}
                    onCheckedChange={(checked) =>
                      upsertItem('experience', { ...item, current: checked })
                    }
                  />
                </label>
                <Field label="Description">
                  <MarkdownEditor
                    value={item.description ?? ''}
                    onChange={(description) =>
                      upsertItem('experience', { ...item, description })
                    }
                    rows={4}
                    placeholder="Describe the role. Start a line with - to make a bullet."
                  />
                </Field>
              </RepeatableItem>
            )}
          />
        )

      case 'education':
        return (
          <RepeatableList
            items={master.education}
            getId={(item) => item.id}
            onReorder={(items) =>
              reorderMaster(
                'education',
                items.map((item) => item.id),
              )
            }
            addLabel="Add education"
            onAdd={() => upsertItem('education', newEducation())}
            emptyHint="No education yet."
            renderItem={(item, handle) => (
              <RepeatableItem
                handle={handle}
                title={item.school || 'New education'}
                onRemove={() => removeItem('education', item.id)}
              >
                <FieldGrid>
                  <Field label="School">
                    <Input
                      value={item.school}
                      onChange={(event) =>
                        upsertItem('education', {
                          ...item,
                          school: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Degree">
                    <Input
                      value={item.degree ?? ''}
                      onChange={(event) =>
                        upsertItem('education', {
                          ...item,
                          degree: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Field">
                    <Input
                      value={item.field ?? ''}
                      onChange={(event) =>
                        upsertItem('education', {
                          ...item,
                          field: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="GPA">
                    <Input
                      value={item.gpa ?? ''}
                      onChange={(event) =>
                        upsertItem('education', {
                          ...item,
                          gpa: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Start">
                    <MonthYearPicker
                      value={item.startDate}
                      placeholder="Start"
                      onChange={(value) =>
                        upsertItem('education', {
                          ...item,
                          startDate: value ?? '',
                        })
                      }
                    />
                  </Field>
                  <Field label="End">
                    <MonthYearPicker
                      value={item.endDate}
                      placeholder="End"
                      onChange={(value) =>
                        upsertItem('education', {
                          ...item,
                          endDate: value ?? '',
                        })
                      }
                    />
                  </Field>
                </FieldGrid>
              </RepeatableItem>
            )}
          />
        )

      case 'skills':
        return <SkillsEditor skills={master.skills} onChange={update} />

      case 'projects':
        return (
          <RepeatableList
            items={master.projects}
            getId={(item) => item.id}
            onReorder={(items) =>
              reorderMaster(
                'projects',
                items.map((item) => item.id),
              )
            }
            addLabel="Add project"
            onAdd={() => upsertItem('projects', newProject())}
            emptyHint="No projects yet."
            renderItem={(item, handle) => (
              <RepeatableItem
                handle={handle}
                title={item.name || 'New project'}
                onRemove={() => removeItem('projects', item.id)}
              >
                <FieldGrid>
                  <Field label="Name">
                    <Input
                      value={item.name}
                      onChange={(event) =>
                        upsertItem('projects', {
                          ...item,
                          name: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Link">
                    <Input
                      value={item.link ?? ''}
                      onChange={(event) =>
                        upsertItem('projects', {
                          ...item,
                          link: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Tech stack" className="sm:col-span-2">
                    <Input
                      value={item.techStack.join(', ')}
                      placeholder="TypeScript, PostgreSQL, AWS"
                      onChange={(event) =>
                        upsertItem('projects', {
                          ...item,
                          techStack: event.target.value
                            .split(',')
                            .map((entry) => entry.trim())
                            .filter(Boolean),
                        })
                      }
                    />
                  </Field>
                </FieldGrid>
                <Field label="Description">
                  <MarkdownEditor
                    value={item.description ?? ''}
                    onChange={(description) =>
                      upsertItem('projects', { ...item, description })
                    }
                    rows={3}
                    placeholder="What it does and the impact."
                  />
                </Field>
              </RepeatableItem>
            )}
          />
        )

      case 'certifications':
        return (
          <RepeatableList
            items={master.certifications}
            getId={(item) => item.id}
            onReorder={(items) =>
              reorderMaster(
                'certifications',
                items.map((item) => item.id),
              )
            }
            addLabel="Add certification"
            onAdd={() => upsertItem('certifications', newCertification())}
            emptyHint="No certifications yet."
            renderItem={(item, handle) => (
              <RepeatableItem
                handle={handle}
                title={item.name || 'New certification'}
                onRemove={() => removeItem('certifications', item.id)}
              >
                <FieldGrid>
                  <Field label="Name">
                    <Input
                      value={item.name}
                      onChange={(event) =>
                        upsertItem('certifications', {
                          ...item,
                          name: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Issuer">
                    <Input
                      value={item.issuer ?? ''}
                      onChange={(event) =>
                        upsertItem('certifications', {
                          ...item,
                          issuer: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Issued">
                    <MonthYearPicker
                      value={item.issuedDate}
                      placeholder="Issued"
                      onChange={(value) =>
                        upsertItem('certifications', {
                          ...item,
                          issuedDate: value ?? '',
                        })
                      }
                    />
                  </Field>
                  <Field label="Link">
                    <Input
                      value={item.link ?? ''}
                      onChange={(event) =>
                        upsertItem('certifications', {
                          ...item,
                          link: event.target.value,
                        })
                      }
                    />
                  </Field>
                </FieldGrid>
              </RepeatableItem>
            )}
          />
        )

      case 'languages':
        return (
          <RepeatableList
            items={master.languages}
            getId={(item) => item.id}
            onReorder={(items) =>
              reorderMaster(
                'languages',
                items.map((item) => item.id),
              )
            }
            addLabel="Add language"
            onAdd={() => upsertItem('languages', newLanguage())}
            emptyHint="No languages yet."
            renderItem={(item, handle) => (
              <RepeatableItem
                handle={handle}
                title={item.name || 'New language'}
                onRemove={() => removeItem('languages', item.id)}
              >
                <FieldGrid>
                  <Field label="Language">
                    <Input
                      value={item.name}
                      onChange={(event) =>
                        upsertItem('languages', {
                          ...item,
                          name: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Proficiency">
                    <Input
                      value={item.proficiency ?? ''}
                      placeholder="Native, Fluent, Conversational"
                      onChange={(event) =>
                        upsertItem('languages', {
                          ...item,
                          proficiency: event.target.value,
                        })
                      }
                    />
                  </Field>
                </FieldGrid>
              </RepeatableItem>
            )}
          />
        )

      default:
        return null
    }
  }

  return (
    <div className="space-y-7">
      <PageHeading
        eyebrow="Master resume"
        title="Master resume"
        description="Tailoring always edits a copy, never this."
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <span
              role="status"
              aria-live="polite"
              className={cn(
                'text-xs',
                status === 'error' || status === 'conflict'
                  ? 'text-destructive'
                  : 'text-muted-foreground',
              )}
            >
              {status === 'saved'
                ? 'Saved'
                : status === 'saving'
                  ? 'Saving…'
                  : status === 'dirty'
                    ? 'Unsaved changes'
                    : status === 'conflict'
                      ? 'Unable to save: newer changes exist'
                      : 'Unable to save'}
            </span>
            {status === 'error' ? (
              <Button type="button" size="sm" variant="outline" onClick={retry}>
                Retry
              </Button>
            ) : null}
            <Link
              href="/resume/import"
              className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
            >
              <FileUp className="size-4" /> Import from PDF
            </Link>
          </div>
        }
      />

      {status === 'conflict' ? (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive-soft text-foreground flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 text-sm"
        >
          <p className="min-w-[16rem] flex-1">
            This resume changed in another tab or window. Your local edit has
            not been discarded.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void loadServer()}
          >
            Load latest
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!serverSnapshot}
            onClick={overwriteWithServer}
          >
            Use my copy
          </Button>
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] xl:gap-10">
        <div className="min-w-0 space-y-5">
          <nav
            aria-label="Resume sections"
            className="bg-glass-strong border-line sticky top-16 z-20 -mx-1 flex gap-4 overflow-x-auto border-b px-1 py-3 text-sm backdrop-blur"
          >
            {SECTIONS.map((section) => {
              const done = sectionComplete(section.key, master)
              const isActive = section.key === active
              return (
                <button
                  key={section.key}
                  type="button"
                  onClick={() => goTo(section.key)}
                  aria-current={isActive ? 'true' : undefined}
                  className={cn(
                    'focus-visible:ring-ring inline-flex shrink-0 items-center gap-2 rounded-md px-1.5 py-1 focus-visible:ring-2 focus-visible:outline-none',
                    isActive
                      ? 'text-brand font-medium'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {done ? (
                    <span
                      aria-hidden
                      className="bg-brand size-1.5 rounded-full"
                    />
                  ) : null}
                  {section.label}
                </button>
              )
            })}
          </nav>

          {SECTIONS.map((section) => (
            <Section
              key={section.key}
              id={`section-${section.key}`}
              title={section.label}
              enabled={
                section.toggle
                  ? visibility[section.key as ResumeSectionKey]
                  : undefined
              }
              onEnabledChange={
                section.toggle
                  ? (value) =>
                      setSectionEnabled(section.key as ResumeSectionKey, value)
                  : undefined
              }
            >
              {renderBody(section.key)}
            </Section>
          ))}
        </div>

        <PreviewAside data={previewData} />
      </div>
    </div>
  )
}
