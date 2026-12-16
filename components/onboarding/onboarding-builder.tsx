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
import { buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  DEFAULT_HEADER_FIELDS,
  DEFAULT_SECTION_VISIBILITY,
} from '@/lib/constants'
import { useAppStore } from '@/lib/data/store'
import { createId } from '@/lib/id'
import { tailoredFromMaster } from '@/lib/tailoring'
import type {
  Certification,
  Education,
  Experience,
  HeaderFieldKey,
  Language,
  MasterResumeData,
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

function sectionComplete(
  key: SectionKey,
  master: MasterResumeData,
  skillName: (skillId: string) => string,
): boolean {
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
      return master.skills.some((item) => hasText(skillName(item.skillId)))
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

export function MasterEditor() {
  const master = useAppStore((state) => state.master)
  const catalog = useAppStore((state) => state.skills)
  const [active, setActive] = useState<SectionKey>('headline')

  const store = useAppStore.getState.bind(useAppStore)
  const previewData = tailoredFromMaster(master, catalog)
  const headerFields = {
    ...DEFAULT_HEADER_FIELDS,
    ...master.resume.headerFields,
  }
  const visibility = {
    ...DEFAULT_SECTION_VISIBILITY,
    ...master.resume.sectionVisibility,
  }

  const skillName = (skillId: string) =>
    catalog.find((skill) => skill.id === skillId)?.name ?? ''

  function goTo(section: SectionKey) {
    setActive(section)
    document.getElementById(`section-${section}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  function setHeaderField(key: HeaderFieldKey, value: boolean) {
    store().updateMaster({ headerFields: { ...headerFields, [key]: value } })
  }

  function setSectionEnabled(key: ResumeSectionKey, value: boolean) {
    store().updateMaster({ sectionVisibility: { ...visibility, [key]: value } })
  }

  function newExperience(): Experience {
    return {
      id: createId('exp'),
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
      id: createId('edu'),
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
      id: createId('proj'),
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
      id: createId('cert'),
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
      id: createId('lang'),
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
                store().updateMaster({ headline: event.target.value })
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
            onChange={(summary) => store().updateMaster({ summary })}
          />
        )

      case 'contact': {
        const contact = master.resume.contact
        const set = (patch: Partial<typeof contact>) =>
          store().updateMaster({ contact: { ...contact, ...patch } })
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
              store().reorderMasterSection(
                'experience',
                items.map((item) => item.id),
              )
            }
            addLabel="Add experience"
            onAdd={() => store().upsertExperience(newExperience())}
            emptyHint="No roles yet. Add the work that makes you a strong candidate."
            renderItem={(item, handle) => (
              <RepeatableItem
                handle={handle}
                title={item.title || 'New role'}
                onRemove={() => store().removeExperience(item.id)}
              >
                <FieldGrid>
                  <Field label="Title">
                    <Input
                      value={item.title}
                      onChange={(event) =>
                        store().upsertExperience({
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
                        store().upsertExperience({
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
                        store().upsertExperience({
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
                        store().upsertExperience({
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
                        store().upsertExperience({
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
                      store().upsertExperience({ ...item, current: checked })
                    }
                  />
                </label>
                <Field label="Description">
                  <MarkdownEditor
                    value={item.description ?? ''}
                    onChange={(description) =>
                      store().upsertExperience({ ...item, description })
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
              store().reorderMasterSection(
                'education',
                items.map((item) => item.id),
              )
            }
            addLabel="Add education"
            onAdd={() => store().upsertEducation(newEducation())}
            emptyHint="No education yet."
            renderItem={(item, handle) => (
              <RepeatableItem
                handle={handle}
                title={item.school || 'New education'}
                onRemove={() => store().removeEducation(item.id)}
              >
                <FieldGrid>
                  <Field label="School">
                    <Input
                      value={item.school}
                      onChange={(event) =>
                        store().upsertEducation({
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
                        store().upsertEducation({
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
                        store().upsertEducation({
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
                        store().upsertEducation({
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
                        store().upsertEducation({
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
                        store().upsertEducation({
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
        return <SkillsEditor />

      case 'projects':
        return (
          <RepeatableList
            items={master.projects}
            getId={(item) => item.id}
            onReorder={(items) =>
              store().reorderMasterSection(
                'projects',
                items.map((item) => item.id),
              )
            }
            addLabel="Add project"
            onAdd={() => store().upsertProject(newProject())}
            emptyHint="No projects yet."
            renderItem={(item, handle) => (
              <RepeatableItem
                handle={handle}
                title={item.name || 'New project'}
                onRemove={() => store().removeProject(item.id)}
              >
                <FieldGrid>
                  <Field label="Name">
                    <Input
                      value={item.name}
                      onChange={(event) =>
                        store().upsertProject({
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
                        store().upsertProject({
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
                        store().upsertProject({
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
                      store().upsertProject({ ...item, description })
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
              store().reorderMasterSection(
                'certifications',
                items.map((item) => item.id),
              )
            }
            addLabel="Add certification"
            onAdd={() => store().upsertCertification(newCertification())}
            emptyHint="No certifications yet."
            renderItem={(item, handle) => (
              <RepeatableItem
                handle={handle}
                title={item.name || 'New certification'}
                onRemove={() => store().removeCertification(item.id)}
              >
                <FieldGrid>
                  <Field label="Name">
                    <Input
                      value={item.name}
                      onChange={(event) =>
                        store().upsertCertification({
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
                        store().upsertCertification({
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
                        store().upsertCertification({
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
                        store().upsertCertification({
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
              store().reorderMasterSection(
                'languages',
                items.map((item) => item.id),
              )
            }
            addLabel="Add language"
            onAdd={() => store().upsertLanguage(newLanguage())}
            emptyHint="No languages yet."
            renderItem={(item, handle) => (
              <RepeatableItem
                handle={handle}
                title={item.name || 'New language'}
                onRemove={() => store().removeLanguage(item.id)}
              >
                <FieldGrid>
                  <Field label="Language">
                    <Input
                      value={item.name}
                      onChange={(event) =>
                        store().upsertLanguage({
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
                        store().upsertLanguage({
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
          <Link
            href="/resume/import"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            <FileUp className="size-4" /> Import from PDF
          </Link>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] xl:gap-10">
        <div className="min-w-0 space-y-5">
          <nav
            aria-label="Resume sections"
            className="bg-background/95 border-border sticky top-16 z-20 -mx-1 flex gap-4 overflow-x-auto border-b px-1 py-3 text-sm backdrop-blur"
          >
            {SECTIONS.map((section) => {
              const done = sectionComplete(section.key, master, skillName)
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
