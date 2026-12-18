/**
 * Domain types for Sievy.
 *
 * These mirror the Postgres schema in docs/DATABASE.md. They are used by the
 * local repository and will be shared with the Drizzle schema and server
 * repository.
 */

export type ID = string

export type ApplicationStatus =
  'saved' | 'applied' | 'heard_back' | 'interviewing' | 'rejected' | 'offer'

export type WorkMode = 'remote' | 'hybrid' | 'onsite'

export type EmploymentType =
  'full_time' | 'part_time' | 'contract' | 'internship'

export type SalaryPeriod = 'hourly' | 'monthly' | 'yearly'

export type SkillLevel = 'beginner' | 'working' | 'proficient' | 'expert'

export type JobSkillSource = 'manual'

export type InterviewType = 'phone' | 'technical' | 'onsite' | 'virtual'

export type ResumeSectionKey =
  | 'summary'
  | 'contact'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'languages'

export interface ContactDetails {
  fullName?: string
  email?: string
  phone?: string
  location?: string
  linkedin?: string
  github?: string
  website?: string
  portfolio?: string
}

/** Optional resume header fields the user can show or hide. */
export type HeaderFieldKey =
  'headline' | 'location' | 'phone' | 'email' | 'links'

export type HeaderFieldVisibility = Record<HeaderFieldKey, boolean>

export interface Experience {
  id: ID
  resumeId: ID
  company: string
  title: string
  location?: string
  startDate?: string
  endDate?: string
  current: boolean
  /** Freeform markdown body. `- ` lines render as bullets. */
  description?: string
  sortOrder: number
}

export interface Education {
  id: ID
  resumeId: ID
  school: string
  degree?: string
  field?: string
  location?: string
  startDate?: string
  endDate?: string
  gpa?: string
  sortOrder: number
}

export interface Project {
  id: ID
  resumeId: ID
  name: string
  description?: string
  techStack: string[]
  link?: string
  sortOrder: number
}

export interface Certification {
  id: ID
  resumeId: ID
  name: string
  issuer?: string
  issuedDate?: string
  link?: string
  sortOrder: number
}

export interface Language {
  id: ID
  resumeId: ID
  name: string
  proficiency?: string
  sortOrder: number
}

export interface Resume {
  id: ID
  userId: ID
  headline: string
  summary: string
  contact: ContactDetails
  templateId: string
  /** Which optional header fields render above the body. */
  headerFields?: HeaderFieldVisibility
  /** Which body sections are enabled. Absent means all enabled. */
  sectionVisibility?: Record<ResumeSectionKey, boolean>
  createdAt: string
  updatedAt: string
}

export interface ResumeSkill {
  id: ID
  resumeId: ID
  name: string
  normalized: string
  category?: string
  level?: SkillLevel
  sortOrder: number
}

export interface JobSkill {
  id: ID
  jobApplicationId: ID
  name: string
  normalized: string
  required: boolean
  source: JobSkillSource
}

export interface Company {
  id: ID
  userId: ID
  name: string
  normalizedName: string
  website?: string
  careersUrl?: string
  industry?: string
  size?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface JobApplication {
  id: ID
  userId: ID
  companyId: ID
  position: string
  jobUrl?: string
  jobDescription?: string
  location?: string
  workMode?: WorkMode
  employmentType?: EmploymentType
  salaryMin?: number
  salaryMax?: number
  salaryCurrency?: string
  salaryPeriod?: SalaryPeriod
  expectedSalary?: number
  equity?: string
  bonus?: string
  benefits?: string
  source?: string
  appliedDate?: string
  status: ApplicationStatus
  statusChangedAt?: string
  nextFollowUpDate?: string
  notes?: string
  version: number
  createdAt: string
  updatedAt: string
}

export interface ApplicationStatusHistory {
  id: ID
  jobApplicationId: ID
  status: ApplicationStatus
  changedAt: string
  note?: string
}

export interface Interview {
  id: ID
  jobApplicationId: ID
  round: number
  type: InterviewType
  scheduledAt?: string
  outcome?: string
  notes?: string
}

export interface ContactPerson {
  id: ID
  jobApplicationId: ID
  name: string
  role?: string
  email?: string
  phone?: string
  notes?: string
}

/**
 * Rows the user pulled out of the tailored copy, kept aside so they can be
 * restored. Never rendered to PDF or ATS text.
 */
export interface RemovedItems {
  experience: TailoredExperience[]
  education: TailoredEducation[]
  skills: TailoredSkill[]
  projects: TailoredProject[]
  certifications: TailoredCertification[]
  languages: TailoredLanguage[]
}

/** Tailored collections that support remove-and-restore. */
export type ListKey = keyof RemovedItems

/**
 * Full JSONB snapshot stored on a tailored resume version. Self-contained: no
 * foreign keys back to the master, so re-tailoring never touches master data.
 */
export interface TailoredResumeData {
  headline: string
  summary: string
  contact: ContactDetails
  experience: TailoredExperience[]
  education: TailoredEducation[]
  skills: TailoredSkill[]
  projects: TailoredProject[]
  certifications: TailoredCertification[]
  languages: TailoredLanguage[]
  sectionOrder: ResumeSectionKey[]
  sectionVisibility: Record<ResumeSectionKey, boolean>
  /** Which header fields render; absent means all visible. */
  headerFields?: HeaderFieldVisibility
  /** Absent on snapshots written before the removed tray existed. */
  removed?: RemovedItems
}

export interface TailoredExperience {
  company: string
  title: string
  location?: string
  startDate?: string
  endDate?: string
  current: boolean
  /** Freeform markdown body. `- ` lines render as bullets. */
  description?: string
}

export interface TailoredEducation {
  school: string
  degree?: string
  field?: string
  location?: string
  startDate?: string
  endDate?: string
  gpa?: string
}

export interface TailoredProject {
  name: string
  description?: string
  techStack: string[]
  link?: string
}

export interface TailoredCertification {
  name: string
  issuer?: string
  issuedDate?: string
  link?: string
}

export interface TailoredLanguage {
  name: string
  proficiency?: string
}

export interface TailoredSkill {
  name: string
  category?: string
  level?: SkillLevel
}

export interface TailoredResume {
  id: ID
  userId: ID
  tailoredResumeId: ID
  resumeId: ID
  jobApplicationId?: ID
  version: number
  data: TailoredResumeData
  fileName?: string
  createdAt: string
  updatedAt: string
}

export interface TailoredResumeSeries {
  id: ID
  userId: ID
  masterResumeId: ID
  jobApplicationId?: ID
  name: string
  currentVersion: number
  createdAt: string
  updatedAt: string
}

/** Master-resume collections that can be reordered by the builder. */
export type MasterSection =
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'languages'

/** The master resume plus all its child rows, hydrated for the UI. */
export interface MasterResumeData {
  resume: Resume
  experience: Experience[]
  education: Education[]
  skills: ResumeSkill[]
  projects: Project[]
  certifications: Certification[]
  languages: Language[]
}

/** Master collections that can hold half-finished, prunable rows. */
export type PrunableMasterSection =
  'experience' | 'education' | 'projects' | 'certifications' | 'languages'

export interface MasterResumeSnapshot {
  data: MasterResumeData
  version: number
}

export type JobSkillView = JobSkill

export interface JobDetail {
  job: JobApplication
  company?: Company
  history: ApplicationStatusHistory[]
  interviews: Interview[]
  contacts: ContactPerson[]
  skills: JobSkillView[]
  tailored: TailoredResume[]
}

export interface CreateJobInput {
  id?: ID
  companyName: string
  position: string
  jobDescription?: string
  jobUrl?: string
  location?: string
  workMode?: WorkMode
  employmentType?: EmploymentType
  salaryMin?: number
  salaryMax?: number
  salaryCurrency?: string
  salaryPeriod?: SalaryPeriod
  expectedSalary?: number
  equity?: string
  bonus?: string
  benefits?: string
  source?: string
  appliedDate?: string
  nextFollowUpDate?: string
  notes?: string
  status?: ApplicationStatus
  skills?: { name: string; required: boolean }[]
}

export type UpdateJobInput = Partial<
  Omit<CreateJobInput, 'nextFollowUpDate'>
> & {
  id: string
  expectedVersion: number
  mutationId: string
  nextFollowUpDate?: string | null
}

export interface SaveTailoredInput {
  id?: ID
  seriesId?: ID
  jobApplicationId?: ID
  expectedVersion?: number
  data: TailoredResumeData
  fileName?: string
  name?: string
  mutationId: string
}

export interface SaveMasterInput {
  data: MasterResumeData
  expectedVersion: number
  mutationId: string
}

export interface SaveMasterResult {
  data: MasterResumeData
  version: number
}

export interface StandaloneTailoredSummary extends TailoredResumeSeries {
  latestVersion?: TailoredResume
}

export interface DashboardData {
  counts: Record<ApplicationStatus, number>
  total: number
  followUps: JobApplication[]
  recent: JobApplication[]
  companies: Company[]
  jobs: JobApplication[]
}

export interface TailoredSeriesDetail {
  series: TailoredResumeSeries
  versions: TailoredResume[]
}

export interface TailoredSaveResult extends TailoredSeriesDetail {
  version: TailoredResume
}
