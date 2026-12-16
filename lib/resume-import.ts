import type { ContactDetails } from '@/lib/types'

/**
 * Best-effort resume parsing. No AI: plain heuristics over text extracted from
 * the user's own PDF. The UI always shows a review step so the user can fix
 * anything before it fills the master resume.
 */

export interface ParsedExperience {
  company: string
  title: string
  location?: string
  startDate?: string
  endDate?: string
  current: boolean
  description: string
}

export interface ParsedEducation {
  school: string
  degree?: string
  field?: string
  location?: string
  startDate?: string
  endDate?: string
  gpa?: string
}

export interface ParsedSkill {
  name: string
  category?: string
}

export interface ParsedProject {
  name: string
  description?: string
  link?: string
  techStack: string[]
}

export interface ParsedCertification {
  name: string
  issuer?: string
  issuedDate?: string
  link?: string
}

export interface ParsedLanguage {
  name: string
  proficiency?: string
}

export interface ParsedResume {
  contact: ContactDetails
  headline: string
  summary: string
  experience: ParsedExperience[]
  education: ParsedEducation[]
  skills: ParsedSkill[]
  projects: ParsedProject[]
  certifications: ParsedCertification[]
  languages: ParsedLanguage[]
}

const MONTHS: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
}

type SectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'languages'

const SECTION_PATTERNS: { key: SectionKey; re: RegExp }[] = [
  { key: 'summary', re: /^(summary|profile|objective|about)\b/i },
  {
    key: 'experience',
    re: /^(work\s+)?experience\b|^employment\b|^work\s+history\b|^professional\s+experience\b/i,
  },
  { key: 'education', re: /^education\b|^academic/i },
  {
    key: 'skills',
    re: /^(technical\s+)?skills\b|^technologies\b|^competencies\b|^core\s+competencies\b/i,
  },
  { key: 'projects', re: /^projects?\b|^selected\s+projects\b/i },
  {
    key: 'certifications',
    re: /^(certifications?|certificates?|licenses?)\b/i,
  },
  { key: 'languages', re: /^languages?\b/i },
]

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/
const PHONE_RE = /(\+?\d[\d().\s-]{7,}\d)/
const URL_RE =
  /((?:https?:\/\/)?(?:www\.)?[\w-]+\.[a-z]{2,}(?:\/[\w./?%#=&-]*)?)/i
const DATE_TOKEN = '(?:[A-Za-z]{3,9}\\.?\\s*)?\\d{4}'
const RANGE_RE = new RegExp(
  `(${DATE_TOKEN})\\s*(?:[-–—]|to|until)\\s*(${DATE_TOKEN}|present|current|now)`,
  'i',
)

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function clean(line: string): string {
  return line.replace(/\s+/g, ' ').trim()
}

function isBullet(line: string): boolean {
  return /^\s*[•▪◦‣·\-*–—]\s+/.test(line)
}

function stripBullet(line: string): string {
  return clean(line.replace(/^\s*[•▪◦‣·\-*–—]\s+/, ''))
}

function parseMonthToken(
  token: string,
): { value?: string; present?: boolean } | null {
  const value = token.trim().toLowerCase()
  if (/present|current|now/.test(value)) return { present: true }
  const match = value.match(/([a-z]{3,9})?\.?\s*(\d{4})/)
  if (!match) return null
  const year = match[2]
  const month = match[1] ? MONTHS[match[1].slice(0, 3)] : undefined
  return { value: `${year}-${pad(month ?? 1)}` }
}

function matchRange(line: string): {
  start?: string
  end?: string
  current: boolean
  full: string
} | null {
  const match = RANGE_RE.exec(line)
  if (!match) return null
  const start = parseMonthToken(match[1])
  const end = parseMonthToken(match[2])
  return {
    start: start?.value,
    end: end?.value,
    current: Boolean(end?.present),
    full: match[0],
  }
}

function detectSection(line: string): SectionKey | null {
  const value = clean(line).replace(/[:#]+$/, '')
  if (value.length > 44) return null
  for (const { key, re } of SECTION_PATTERNS) {
    if (re.test(value)) return key
  }
  return null
}

function splitNameValue(text: string): { title: string; company: string } {
  const value = clean(text)
  for (const separator of [' — ', ' – ', ' | ', ' · ', ' at ', ' @ ']) {
    const index = value.toLowerCase().indexOf(separator.toLowerCase())
    if (index > 0) {
      return {
        title: value.slice(0, index).trim(),
        company: value.slice(index + separator.length).trim(),
      }
    }
  }
  const comma = value.indexOf(',')
  if (comma > 0 && comma < value.length - 2) {
    return {
      title: value.slice(0, comma).trim(),
      company: value.slice(comma + 1).trim(),
    }
  }
  return { title: value, company: '' }
}

const NAME_RE = /^[A-Za-z][A-Za-z.'-]*(?:\s+[A-Za-z][A-Za-z.'-]*){1,3}$/
const LOCATION_RE = /^[A-Za-z][A-Za-z.' -]+,\s*[A-Za-z][A-Za-z.' -]+$/

function cleanHeadLine(line: string): string {
  return clean(
    line
      .replace(new RegExp(EMAIL_RE, 'g'), ' ')
      .replace(new RegExp(PHONE_RE, 'g'), ' ')
      .replace(new RegExp(URL_RE, 'gi'), ' ')
      .replace(
        /\b(mobile|phone|tel|telephone|email|e-mail|location|address|linkedin|github|website|portfolio)\b\s*:?/gi,
        ' ',
      ),
  )
}

function extractContact(lines: string[]): {
  contact: ContactDetails
  headline: string
  bodyStart: number
} {
  const contact: ContactDetails = {}
  const head = lines.slice(0, 12)
  const joined = head.join('  ')

  const email = joined.match(EMAIL_RE)
  if (email) contact.email = email[0]

  const phone = joined.match(PHONE_RE)
  if (phone) contact.phone = phone[0].trim()

  for (const line of head) {
    const withoutEmail = line.replace(new RegExp(EMAIL_RE, 'g'), ' ')
    const urls = withoutEmail.match(new RegExp(URL_RE, 'gi')) ?? []
    for (const url of urls) {
      const lower = url.toLowerCase()
      if (lower.includes('linkedin')) contact.linkedin ??= url
      else if (lower.includes('github')) contact.github ??= url
      else if (!contact.website) contact.website = url
    }
  }

  const cleanedHead = head.map((line) => cleanHeadLine(line))
  const nameIndex = cleanedHead.findIndex(
    (line) => NAME_RE.test(line) && !detectSection(line),
  )
  if (nameIndex >= 0) contact.fullName = cleanedHead[nameIndex]

  for (const line of cleanedHead) {
    const location = line
      .split(/[|•·]/)
      .map(clean)
      .find((part) => LOCATION_RE.test(part))
    if (location) {
      contact.location = location
      break
    }
  }

  const headlineLine = cleanedHead
    .slice(nameIndex + 1)
    .find((line) => line && !detectSection(line) && line.length < 80)
  const headline = headlineLine
    ? clean(headlineLine.split(/[|•·]/)[0] ?? '')
    : ''

  return { contact, headline, bodyStart: Math.max(nameIndex, 0) + 1 }
}

function parseExperience(lines: string[]): ParsedExperience[] {
  const entries: ParsedExperience[] = []
  const headers: {
    index: number
    range: NonNullable<ReturnType<typeof matchRange>>
  }[] = []
  lines.forEach((line, index) => {
    const range = matchRange(line)
    if (range) headers.push({ index, range })
  })
  if (!headers.length) return entries

  const blocks = headers.map((header) => {
    const previous = lines[header.index - 1]
    const hasCompanyLine = Boolean(
      previous &&
      !isBullet(previous) &&
      !matchRange(previous) &&
      !/[.]$/.test(previous) &&
      previous.length < 70 &&
      /^[A-Z]/.test(previous),
    )
    return {
      ...header,
      headerStart: hasCompanyLine ? header.index - 1 : header.index,
      companyLine: hasCompanyLine ? previous : undefined,
    }
  })

  blocks.forEach((block, position) => {
    const bodyEnd =
      position + 1 < blocks.length
        ? blocks[position + 1].headerStart
        : lines.length
    const remainder = clean(lines[block.index].replace(block.range.full, ''))
    const parsed = splitNameValue(remainder)
    const title = parsed.title
    const company = parsed.company || block.companyLine || ''

    const body: string[] = []
    for (const line of lines.slice(block.index + 1, bodyEnd)) {
      if (!line) continue
      if (isBullet(line)) {
        body.push(`- ${stripBullet(line)}`)
      } else if (body.length && body[body.length - 1].startsWith('- ')) {
        body[body.length - 1] = `${body[body.length - 1]} ${line}`
      } else {
        body.push(line)
      }
    }

    entries.push({
      title,
      company,
      startDate: block.range.start,
      endDate: block.range.current ? undefined : block.range.end,
      current: block.range.current,
      description: body.join('\n'),
    })
  })

  return entries
}

function parseEducation(lines: string[]): ParsedEducation[] {
  const entries: ParsedEducation[] = []
  for (const line of lines) {
    if (!line.trim()) continue
    const range = matchRange(line)
    const text = clean(range ? line.replace(range.full, '') : line)
    const lower = text.toLowerCase()
    const isDegree =
      /bachelor|master|m\.?s\.?|b\.?s\.?|ph\.?d|doctor|associate|diploma|degree/.test(
        lower,
      )
    if (!isDegree && !range) continue
    const { title, company } = splitNameValue(text)
    const degreeMatch = text.match(
      /\b(b\.?s\.?|m\.?s\.?|b\.?a\.?|m\.?a\.?|ph\.?d|bachelor(?:'s)?|master(?:'s)?|doctorate|associate)\b/i,
    )
    entries.push({
      school: company || title,
      degree: degreeMatch ? degreeMatch[0] : undefined,
      field: undefined,
      startDate: range?.start,
      endDate: range?.current ? undefined : range?.end,
    })
  }
  return entries
}

function parseSkills(lines: string[]): ParsedSkill[] {
  const skills: ParsedSkill[] = []
  const seen = new Set<string>()
  let lastCategory: string | undefined
  for (const line of lines) {
    const text = isBullet(line) ? stripBullet(line) : clean(line)
    if (!text) continue
    const labelled = text.match(/^([A-Za-z &/+.-]{2,30}):\s*(.+)$/)
    const category = labelled ? labelled[1].trim() : lastCategory
    if (labelled) lastCategory = category
    const names = (labelled ? labelled[2] : text)
      .split(/[,|•·;]/)
      .map((name) => clean(name))
      .filter((name) => name.length > 0 && name.length < 40)
    for (const name of names) {
      const key = name.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      skills.push({ name, category })
    }
  }
  return skills
}

function parseLanguages(lines: string[]): ParsedLanguage[] {
  const languages: ParsedLanguage[] = []
  for (const line of lines) {
    const text = isBullet(line) ? stripBullet(line) : clean(line)
    if (!text) continue
    for (const part of text.split(/[,|•·;]/)) {
      const value = clean(part)
      if (!value) continue
      const match = value.match(/^(.+?)\s*\((.+)\)$/)
      languages.push({
        name: match ? match[1].trim() : value,
        proficiency: match ? match[2].trim() : undefined,
      })
    }
  }
  return languages
}

function parseProjects(lines: string[]): ParsedProject[] {
  const projects: ParsedProject[] = []
  let current: ParsedProject | null = null
  for (const line of lines) {
    if (!line.trim()) continue
    if (isBullet(line)) {
      if (!current) continue
      const bullet = stripBullet(line)
      current.description = current.description
        ? `${current.description}\n- ${bullet}`
        : `- ${bullet}`
      continue
    }
    const link = line.match(URL_RE)?.[0]
    const name = clean(line.replace(URL_RE, ''))
    if (!name) continue
    current = { name, link, techStack: [], description: '' }
    projects.push(current)
  }
  return projects
}

function parseCertifications(lines: string[]): ParsedCertification[] {
  const certifications: ParsedCertification[] = []
  for (const line of lines) {
    const text = isBullet(line) ? stripBullet(line) : clean(line)
    if (!text) continue
    const year = text.match(/\b(19|20)\d{2}\b/)
    const withoutYear = clean(text.replace(/\b(19|20)\d{2}\b/, ''))
    const parts = withoutYear
      .split(/\s[—–|]\s|,\s/)
      .map(clean)
      .filter(Boolean)
    certifications.push({
      name: parts[0] ?? withoutYear,
      issuer: parts[1],
      issuedDate: year ? `${year[0]}-01` : undefined,
    })
  }
  return certifications
}

/** Parses extracted resume text into structured fields. */
export function parseResumeText(raw: string): ParsedResume {
  const lines = raw
    .split('\n')
    .map(clean)
    .filter((line) => line.length > 0)

  const { contact, headline, bodyStart } = extractContact(lines)

  const sections: Record<SectionKey, string[]> = {
    summary: [],
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    languages: [],
  }

  let active: SectionKey | null = null
  let preamble = true
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const detected = detectSection(line)
    if (detected) {
      active = detected
      preamble = false
      continue
    }
    if (active) sections[active].push(line)
    else if (preamble && i > bodyStart + 1) sections.summary.push(line)
  }

  return {
    contact,
    headline,
    summary: sections.summary.join(' ').trim(),
    experience: parseExperience(sections.experience),
    education: parseEducation(sections.education),
    skills: parseSkills(sections.skills),
    projects: parseProjects(sections.projects),
    certifications: parseCertifications(sections.certifications),
    languages: parseLanguages(sections.languages),
  }
}

interface PdfTextItem {
  str?: string
  transform?: number[]
}

function itemsToText(items: PdfTextItem[]): string {
  const parts = items
    .filter(
      (item): item is { str: string; transform: number[] } =>
        typeof item.str === 'string' && Array.isArray(item.transform),
    )
    .map((item) => ({
      str: item.str,
      x: item.transform[4],
      y: item.transform[5],
    }))

  parts.sort((a, b) => b.y - a.y || a.x - b.x)

  const lines: string[] = []
  let currentY: number | null = null
  let line = ''
  for (const part of parts) {
    if (currentY === null || Math.abs(part.y - currentY) > 3) {
      if (line.trim()) lines.push(line.trim())
      line = part.str
      currentY = part.y
    } else {
      line += part.str
    }
  }
  if (line.trim()) lines.push(line.trim())
  return lines.join('\n')
}

/** Extracts selectable text from a PDF, entirely in the browser. */
export async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString()

  const data = new Uint8Array(await file.arrayBuffer())
  const loadingTask = pdfjs.getDocument({ data })
  const doc = await loadingTask.promise
  const pages: string[] = []
  for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
    const page = await doc.getPage(pageNumber)
    const content = await page.getTextContent()
    pages.push(itemsToText(content.items as PdfTextItem[]))
  }
  await loadingTask.destroy()
  return pages.join('\n')
}
