import {
  DEFAULT_HEADER_FIELDS,
  DEFAULT_SECTION_ORDER,
  DEFAULT_SECTION_VISIBILITY,
} from '@/lib/constants'
import { skillKeys, skillsMatch } from '@/lib/skills'
import type {
  ListKey,
  MasterResumeData,
  RemovedItems,
  Skill,
  TailoredResumeData,
} from '@/lib/types'

export function emptyRemoved(): RemovedItems {
  return {
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    languages: [],
  }
}

/**
 * Moves one row out of a section into the removed tray. Returns the same
 * snapshot so callers can hand it straight to the editor.
 */
export function removeItem<K extends ListKey>(
  data: TailoredResumeData,
  section: K,
  item: RemovedItems[K][number],
): TailoredResumeData {
  const removed = { ...emptyRemoved(), ...data.removed }
  const source = data[section] as unknown as RemovedItems[K]

  return {
    ...data,
    [section]: source.filter((entry) => entry !== item),
    removed: {
      ...removed,
      [section]: [...removed[section], item],
    },
  }
}

/** Puts a row from the removed tray back into its section. */
export function restoreItem<K extends ListKey>(
  data: TailoredResumeData,
  section: K,
  item: RemovedItems[K][number],
): TailoredResumeData {
  const removed = { ...emptyRemoved(), ...data.removed }
  const source = data[section] as unknown as RemovedItems[K]

  return {
    ...data,
    [section]: [...source, item],
    removed: {
      ...removed,
      [section]: removed[section].filter((entry) => entry !== item),
    },
  }
}

/** Builds a fresh tailored snapshot from the current master resume. */
export function tailoredFromMaster(
  master: MasterResumeData,
  skills: Skill[],
): TailoredResumeData {
  const skillName = (id: string) =>
    skills.find((skill) => skill.id === id)?.name ?? 'Unknown'

  return {
    headline: master.resume.headline,
    summary: master.resume.summary,
    contact: { ...master.resume.contact },
    experience: master.experience.map((item) => ({
      company: item.company,
      title: item.title,
      location: item.location,
      startDate: item.startDate,
      endDate: item.endDate,
      current: item.current,
      description: item.description,
    })),
    education: master.education.map((item) => ({
      school: item.school,
      degree: item.degree,
      field: item.field,
      location: item.location,
      startDate: item.startDate,
      endDate: item.endDate,
      gpa: item.gpa,
    })),
    skills: master.skills.map((item) => ({
      name: skillName(item.skillId),
      category: item.category,
      level: item.level,
    })),
    projects: master.projects.map((item) => ({
      name: item.name,
      description: item.description,
      techStack: [...item.techStack],
      link: item.link,
    })),
    certifications: master.certifications.map((item) => ({
      name: item.name,
      issuer: item.issuer,
      issuedDate: item.issuedDate,
      link: item.link,
    })),
    languages: master.languages.map((item) => ({
      name: item.name,
      proficiency: item.proficiency,
    })),
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    sectionVisibility: {
      ...DEFAULT_SECTION_VISIBILITY,
      ...master.resume.sectionVisibility,
    },
    headerFields: { ...DEFAULT_HEADER_FIELDS, ...master.resume.headerFields },
    removed: emptyRemoved(),
  }
}

export interface SkillGap {
  /** Job skills marked required that the resume does not cover. */
  missingRequired: string[]
  /** Job skills marked optional that the resume does not cover. */
  missingOptional: string[]
  /** Resume skills the job description never mentions. */
  notInJob: string[]
}

/** True when the master resume has enough content to tailor from. */
export function hasMaster(master: MasterResumeData): boolean {
  const resume = master.resume
  return Boolean(
    resume.headline.trim() ||
    resume.summary.trim() ||
    master.experience.length ||
    master.education.length ||
    master.skills.length ||
    master.projects.length ||
    master.certifications.length ||
    master.languages.length,
  )
}

/** Compares tailored skills against a job's skills, in both directions. */
export function computeGaps(
  data: TailoredResumeData,
  jobSkills: { name: string; required?: boolean }[],
): SkillGap {
  const resumeKeys = new Set<string>()
  for (const skill of data.skills) {
    for (const key of skillKeys(skill.name)) resumeKeys.add(key)
  }
  const jobKeys = new Set<string>()
  for (const skill of jobSkills) {
    for (const key of skillKeys(skill.name)) jobKeys.add(key)
  }

  const coversResume = (name: string) =>
    [...skillKeys(name)].some((key) => resumeKeys.has(key))
  const coversJob = (name: string) =>
    [...skillKeys(name)].some((key) => jobKeys.has(key))

  const pushUnique = (list: string[], name: string) => {
    if (list.some((existing) => skillsMatch(existing, name))) return
    list.push(name)
  }

  const missingRequired: string[] = []
  const missingOptional: string[] = []
  for (const skill of jobSkills) {
    if (coversResume(skill.name)) continue
    pushUnique(skill.required ? missingRequired : missingOptional, skill.name)
  }

  const notInJob: string[] = []
  for (const skill of data.skills) {
    if (coversJob(skill.name)) continue
    pushUnique(notInJob, skill.name)
  }

  return { missingRequired, missingOptional, notInJob }
}
