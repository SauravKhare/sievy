import { DEFAULT_HEADER_FIELDS } from '@/lib/constants'
import { formatDateRange, formatMonth } from '@/lib/format'
import type {
  HeaderFieldVisibility,
  ResumeSectionKey,
  TailoredResumeData,
} from '@/lib/types'

/**
 * Visual resume model shared by the DOM preview (`ResumePaper`) and the PDF
 * renderer (`AtsDocument`). Keeping one builder guarantees the on-screen
 * preview matches the exported document.
 *
 * The layout mirrors the reference template: a single column, with each entry
 * led by a bold title row and an italic subtitle row, both with right-aligned
 * (muted) trailing values.
 */

export interface VisualEntry {
  /** Bold lead line on the left, e.g. a company or school. */
  lead?: string
  /** Muted, right-aligned value paired with `lead`, e.g. a location. */
  leadRight?: string
  /** Italic second line on the left, e.g. a job title or degree. */
  sub?: string
  /** Muted, right-aligned value paired with `sub`, e.g. a date range. */
  subRight?: string
  /** Bold inline label + inline value, e.g. `Frontend: React, Next.js`. */
  inline?: { label: string; value: string }
  /** Markdown body rendered as paragraphs and lists. */
  markdown?: string
  /** Additional plain lines (support inline markdown). */
  lines?: string[]
}

export interface VisualSection {
  key: ResumeSectionKey
  heading: string
  entries: VisualEntry[]
}

export interface ResumeHeader {
  name: string
  headline: string
  location: string
  phone: string
  email: string
  links: string[]
}

export interface ResumeVisual {
  header: ResumeHeader
  headerFields: HeaderFieldVisibility
  sections: VisualSection[]
}

const HEADINGS: Record<ResumeSectionKey, string> = {
  summary: 'Profile',
  contact: 'Contact',
  experience: 'Experience',
  education: 'Education',
  skills: 'Technical Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  languages: 'Languages',
}

/** Sections the reference template renders in this order by default. */
const TEMPLATE_ORDER: ResumeSectionKey[] = [
  'summary',
  'skills',
  'experience',
  'education',
  'projects',
  'certifications',
  'languages',
]

function buildExperience(data: TailoredResumeData): VisualEntry[] {
  return data.experience.map((item) => ({
    lead: item.company,
    leadRight: item.location,
    sub: item.title,
    subRight: formatDateRange(item.startDate, item.endDate, item.current),
    markdown: item.description?.trim() || undefined,
  }))
}

function buildEducation(data: TailoredResumeData): VisualEntry[] {
  return data.education.map((item) => ({
    lead: item.school,
    leadRight: item.location,
    sub: [item.degree, item.field].filter(Boolean).join(' '),
    subRight: formatDateRange(item.startDate, item.endDate),
    lines: item.gpa ? [`GPA ${item.gpa}`] : undefined,
  }))
}

function buildSkills(data: TailoredResumeData): VisualEntry[] {
  const groups = new Map<string, string[]>()
  for (const skill of data.skills) {
    const group = skill.category?.trim() ?? ''
    groups.set(group, [...(groups.get(group) ?? []), skill.name])
  }
  return [...groups.entries()].map(([group, names]) =>
    group
      ? { inline: { label: group, value: names.join(', ') } }
      : { lines: [names.join(', ')] },
  )
}

function buildProjects(data: TailoredResumeData): VisualEntry[] {
  return data.projects.map((item) => ({
    lead: item.name,
    leadRight: item.link,
    markdown: item.description?.trim() || undefined,
    lines: item.techStack.length ? [item.techStack.join(', ')] : undefined,
  }))
}

function buildCertifications(data: TailoredResumeData): VisualEntry[] {
  return data.certifications.map((item) => ({
    lead: item.name,
    leadRight: item.issuedDate ? formatMonth(item.issuedDate) : undefined,
    lines: item.issuer ? [item.issuer] : undefined,
  }))
}

function buildLanguages(data: TailoredResumeData): VisualEntry[] {
  return data.languages.map((item) => ({
    lines: [
      item.proficiency ? `${item.name} (${item.proficiency})` : item.name,
    ],
  }))
}

function buildSection(
  key: ResumeSectionKey,
  data: TailoredResumeData,
): VisualSection | null {
  const heading = HEADINGS[key]
  switch (key) {
    case 'summary':
      return data.summary
        ? { key, heading, entries: [{ markdown: data.summary }] }
        : null
    case 'experience':
      return data.experience.length
        ? { key, heading, entries: buildExperience(data) }
        : null
    case 'education':
      return data.education.length
        ? { key, heading, entries: buildEducation(data) }
        : null
    case 'skills':
      return data.skills.length
        ? { key, heading, entries: buildSkills(data) }
        : null
    case 'projects':
      return data.projects.length
        ? { key, heading, entries: buildProjects(data) }
        : null
    case 'certifications':
      return data.certifications.length
        ? { key, heading, entries: buildCertifications(data) }
        : null
    case 'languages':
      return data.languages.length
        ? { key, heading, entries: buildLanguages(data) }
        : null
    default:
      return null
  }
}

function firstLines(
  value: string | undefined,
  count: number,
): string | undefined {
  if (!value) return undefined
  return (
    value
      .split('\n')
      .filter((line) => line.trim())
      .slice(0, count)
      .join('\n') || undefined
  )
}

function compactSection(section: VisualSection): VisualSection {
  if (section.key === 'experience') {
    return {
      ...section,
      entries: section.entries.slice(0, 1).map((entry) => ({
        ...entry,
        markdown: firstLines(entry.markdown, 2),
      })),
    }
  }
  return section
}

/** Orders sections by the reference template, then by the user's order. */
function orderSections(
  sections: VisualSection[],
  order: ResumeSectionKey[],
): VisualSection[] {
  const rank = new Map<ResumeSectionKey, number>()
  order.forEach((key, index) => rank.set(key, index))
  TEMPLATE_ORDER.forEach((key, index) => {
    if (!rank.has(key)) rank.set(key, order.length + index)
  })
  return [...sections].sort(
    (a, b) => (rank.get(a.key) ?? 0) - (rank.get(b.key) ?? 0),
  )
}

export interface BuildResumeOptions {
  /** Landing card: Experience + Skills only, first role, max two bullets. */
  compact?: boolean
}

export function buildResumeVisual(
  data: TailoredResumeData,
  { compact = false }: BuildResumeOptions = {},
): ResumeVisual {
  const c = data.contact
  const links = [c.linkedin, c.github, c.website, c.portfolio].filter(
    (value): value is string => Boolean(value),
  )

  let sections: VisualSection[] = []
  for (const key of data.sectionOrder) {
    if (key === 'contact' || data.sectionVisibility[key] === false) continue
    const section = buildSection(key, data)
    if (section && section.entries.length) sections.push(section)
  }

  if (compact) {
    sections = sections
      .filter(
        (section) => section.key === 'experience' || section.key === 'skills',
      )
      .map(compactSection)
  }

  return {
    header: {
      name: c.fullName ?? '',
      headline: data.headline ?? '',
      location: c.location ?? '',
      phone: c.phone ?? '',
      email: c.email ?? '',
      links,
    },
    headerFields: { ...DEFAULT_HEADER_FIELDS, ...data.headerFields },
    sections: orderSections(sections, data.sectionOrder),
  }
}
