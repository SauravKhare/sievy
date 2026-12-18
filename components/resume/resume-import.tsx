'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileUp, Loader2, Sparkles, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'

import { MonthYearPicker } from '@/components/app/date-picker'
import { Field } from '@/components/app/field'
import { MarkdownEditor } from '@/components/app/markdown-editor'
import { Section } from '@/components/app/section'
import { PageHeading } from '@/components/app/page-heading'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSaveMaster } from '@/lib/client/hooks'
import { createId, normalizeName } from '@/lib/id'
import { skillsMatch } from '@/lib/skills'
import {
  extractPdfText,
  parseResumeText,
  type ParsedResume,
} from '@/lib/resume-import'
import type { MasterResumeData, MasterResumeSnapshot } from '@/lib/types'

const EMPTY: ParsedResume = {
  contact: {},
  headline: '',
  summary: '',
  experience: [],
  education: [],
  skills: [],
  projects: [],
  certifications: [],
  languages: [],
}

export function ResumeImport({ initial }: { initial: MasterResumeSnapshot }) {
  const router = useRouter()
  const saveMaster = useSaveMaster()
  const inputRef = useRef<HTMLInputElement>(null)
  const [parsed, setParsed] = useState<ParsedResume | null>(null)
  const [busy, setBusy] = useState(false)
  const [fileName, setFileName] = useState('')

  function patchContact(patch: Partial<ParsedResume['contact']>) {
    setParsed((current) =>
      current
        ? { ...current, contact: { ...current.contact, ...patch } }
        : current,
    )
  }

  async function handleFile(file: File) {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Upload a PDF file.')
      return
    }
    setBusy(true)
    setFileName(file.name)
    try {
      const text = await extractPdfText(file)
      if (!text.trim()) {
        toast.error('No text found. The PDF may be an image or scanned.')
        return
      }
      setParsed({ ...EMPTY, ...parseResumeText(text) })
    } catch {
      toast.error('Could not read that PDF. Try another file.')
    } finally {
      setBusy(false)
    }
  }

  function commit() {
    if (!parsed) return
    const resumeId = initial.data.resume.id
    const skills: MasterResumeData['skills'] = []
    parsed.skills.forEach((item) => {
      const name = item.name.trim()
      if (!name || skills.some((row) => skillsMatch(row.name, name))) return
      skills.push({
        id: createId(),
        resumeId,
        name,
        normalized: normalizeName(name),
        category: item.category,
        level: 'proficient',
        sortOrder: skills.length,
      })
    })
    const next: MasterResumeData = {
      resume: {
        ...initial.data.resume,
        headline: parsed.headline,
        summary: parsed.summary,
        contact: parsed.contact,
        updatedAt: new Date().toISOString(),
      },
      experience: parsed.experience.map((item, index) => ({
        id: createId(),
        resumeId,
        company: item.company,
        title: item.title,
        location: item.location,
        startDate: item.startDate,
        endDate: item.endDate,
        current: item.current,
        description: item.description,
        sortOrder: index,
      })),
      education: parsed.education.map((item, index) => ({
        id: createId(),
        resumeId,
        school: item.school,
        degree: item.degree,
        field: item.field,
        startDate: item.startDate,
        endDate: item.endDate,
        gpa: item.gpa,
        sortOrder: index,
      })),
      skills,
      projects: parsed.projects.map((item, index) => ({
        id: createId(),
        resumeId,
        name: item.name,
        description: item.description,
        techStack: item.techStack,
        link: item.link,
        sortOrder: index,
      })),
      certifications: parsed.certifications.map((item, index) => ({
        id: createId(),
        resumeId,
        name: item.name,
        issuer: item.issuer,
        issuedDate: item.issuedDate,
        link: item.link,
        sortOrder: index,
      })),
      languages: parsed.languages.map((item, index) => ({
        id: createId(),
        resumeId,
        name: item.name,
        proficiency: item.proficiency,
        sortOrder: index,
      })),
    }
    saveMaster.mutate(
      {
        data: next,
        expectedVersion: initial.version,
        mutationId: crypto.randomUUID(),
      },
      {
        onSuccess: () => {
          toast('Master resume filled from your PDF. Review and refine it.')
          router.push('/resume')
        },
        onError: (error) => {
          toast.error(
            error instanceof Error
              ? error.message
              : 'Could not save the imported resume.',
          )
        },
      },
    )
  }

  if (!parsed) {
    return (
      <div className="mx-auto max-w-3xl space-y-5 py-2 lg:py-10">
        <div className="bg-card ring-hairline shadow-card rounded-xl p-8 text-center ring-1 sm:p-14">
          <div className="bg-brand-soft text-brand ring-brand-ring mx-auto flex size-14 items-center justify-center rounded-xl ring-1">
            <FileUp className="size-6" />
          </div>
          <h1 className="font-display text-page-title mt-5 font-normal">
            Import your resume
          </h1>
          <p className="text-muted-foreground mx-auto mt-3 max-w-lg text-base leading-relaxed">
            Upload a PDF and we&apos;ll fill in as much of your master resume as
            we can. The PDF is read in your browser before anything is saved,
            and you can fix anything before saving.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <FileUp className="size-4" />
              )}
              {busy ? 'Reading PDF…' : 'Choose PDF'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/resume')}
            >
              Start from scratch
            </Button>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void handleFile(file)
              event.target.value = ''
            }}
          />
        </div>
        <p className="text-muted-foreground text-center text-sm">
          Parsing is best-effort and runs entirely in your browser. No AI, no
          uploads.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-7">
      <PageHeading
        eyebrow="Import"
        title="Review what we found"
        description={`From ${fileName}. Fix anything that looks off, then fill your master resume.`}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setParsed(null)
                setFileName('')
              }}
            >
              Choose another
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={commit}
              disabled={saveMaster.isPending}
            >
              <Sparkles className="size-4" /> Fill master resume
            </Button>
          </>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Section
          title="Contact"
          description="How a recruiter reaches you."
          collapsible={false}
        >
          <div className="space-y-5">
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
              <Field label="Full name">
                <Input
                  value={parsed.contact.fullName ?? ''}
                  onChange={(event) =>
                    patchContact({ fullName: event.target.value })
                  }
                />
              </Field>
              <Field label="Email">
                <Input
                  value={parsed.contact.email ?? ''}
                  onChange={(event) =>
                    patchContact({ email: event.target.value })
                  }
                />
              </Field>
              <Field label="Phone">
                <Input
                  value={parsed.contact.phone ?? ''}
                  onChange={(event) =>
                    patchContact({ phone: event.target.value })
                  }
                />
              </Field>
              <Field label="Location">
                <Input
                  value={parsed.contact.location ?? ''}
                  onChange={(event) =>
                    patchContact({ location: event.target.value })
                  }
                />
              </Field>
              <Field label="LinkedIn">
                <Input
                  value={parsed.contact.linkedin ?? ''}
                  onChange={(event) =>
                    patchContact({ linkedin: event.target.value })
                  }
                />
              </Field>
              <Field label="GitHub">
                <Input
                  value={parsed.contact.github ?? ''}
                  onChange={(event) =>
                    patchContact({ github: event.target.value })
                  }
                />
              </Field>
              <Field label="Website" className="sm:col-span-2">
                <Input
                  value={parsed.contact.website ?? ''}
                  onChange={(event) =>
                    patchContact({ website: event.target.value })
                  }
                />
              </Field>
            </div>
            <Field label="Headline">
              <Input
                value={parsed.headline}
                onChange={(event) =>
                  setParsed({ ...parsed, headline: event.target.value })
                }
              />
            </Field>
            <Field label="Summary">
              <MarkdownEditor
                value={parsed.summary}
                onChange={(summary) => setParsed({ ...parsed, summary })}
                rows={4}
              />
            </Field>
          </div>
        </Section>

        <div className="space-y-5">
          <Section
            title="Experience"
            description={`${parsed.experience.length} found`}
            collapsible={false}
          >
            <div className="mt-4 space-y-3">
              {parsed.experience.map((item, index) => (
                <div
                  key={index}
                  className="border-line border-t pt-3 first:border-t-0 first:pt-0"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium">
                      {item.title || 'Untitled role'}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Remove experience"
                      onClick={() =>
                        setParsed({
                          ...parsed,
                          experience: parsed.experience.filter(
                            (_, i) => i !== index,
                          ),
                        })
                      }
                    >
                      <Trash2 className="size-3" />
                    </Button>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <Input
                      value={item.title}
                      placeholder="Title"
                      onChange={(event) =>
                        setParsed({
                          ...parsed,
                          experience: parsed.experience.map((row, i) =>
                            i === index
                              ? { ...row, title: event.target.value }
                              : row,
                          ),
                        })
                      }
                    />
                    <Input
                      value={item.company}
                      placeholder="Company"
                      onChange={(event) =>
                        setParsed({
                          ...parsed,
                          experience: parsed.experience.map((row, i) =>
                            i === index
                              ? { ...row, company: event.target.value }
                              : row,
                          ),
                        })
                      }
                    />
                    <MonthYearPicker
                      value={item.startDate}
                      placeholder="Start"
                      onChange={(value) =>
                        setParsed({
                          ...parsed,
                          experience: parsed.experience.map((row, i) =>
                            i === index
                              ? { ...row, startDate: value ?? '' }
                              : row,
                          ),
                        })
                      }
                    />
                    <MonthYearPicker
                      value={item.endDate}
                      placeholder="End"
                      onChange={(value) =>
                        setParsed({
                          ...parsed,
                          experience: parsed.experience.map((row, i) =>
                            i === index
                              ? { ...row, endDate: value ?? '' }
                              : row,
                          ),
                        })
                      }
                    />
                  </div>
                  <div className="mt-2">
                    <MarkdownEditor
                      value={item.description}
                      onChange={(description) =>
                        setParsed({
                          ...parsed,
                          experience: parsed.experience.map((row, i) =>
                            i === index ? { ...row, description } : row,
                          ),
                        })
                      }
                      rows={3}
                    />
                  </div>
                </div>
              ))}
              {parsed.experience.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  No experience found. You can add it on the master resume.
                </p>
              ) : null}
            </div>
          </Section>

          <Section
            title="Skills"
            description={`${parsed.skills.length} found`}
            collapsible={false}
          >
            <div className="mt-4 flex flex-wrap gap-1.5">
              {parsed.skills.map((skill, index) => (
                <span
                  key={`${skill.name}-${index}`}
                  className="bg-field border-line inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-xs"
                >
                  {skill.category ? `${skill.category}: ` : ''}
                  {skill.name}
                  <button
                    type="button"
                    aria-label={`Remove ${skill.name}`}
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() =>
                      setParsed({
                        ...parsed,
                        skills: parsed.skills.filter((_, i) => i !== index),
                      })
                    }
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              {parsed.skills.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  No skills found.
                </p>
              ) : null}
            </div>
          </Section>

          {parsed.education.length ? (
            <Section
              title="Education"
              description={`${parsed.education.length} found`}
              collapsible={false}
            >
              <div className="space-y-1">
                {parsed.education.map((item, index) => (
                  <div
                    key={index}
                    className="border-line flex items-center gap-2 border-t py-2 first:border-t-0"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {item.school || 'Untitled'}
                      {item.degree ? ` · ${item.degree}` : ''}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Remove education"
                      onClick={() =>
                        setParsed({
                          ...parsed,
                          education: parsed.education.filter(
                            (_, i) => i !== index,
                          ),
                        })
                      }
                    >
                      <Trash2 className="size-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </Section>
          ) : null}
        </div>
      </div>
    </div>
  )
}
