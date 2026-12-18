import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

import type {
  ApplicationStatus,
  ContactDetails,
  EmploymentType,
  HeaderFieldVisibility,
  InterviewType,
  ResumeSectionKey,
  SalaryPeriod,
  TailoredResumeData,
  WorkMode,
} from '@/lib/types'

import { user } from './auth'

export const applicationStatus = pgEnum('application_status', [
  'saved',
  'applied',
  'heard_back',
  'interviewing',
  'rejected',
  'offer',
])
export const workMode = pgEnum('work_mode', ['remote', 'hybrid', 'onsite'])
export const employmentType = pgEnum('employment_type', [
  'full_time',
  'part_time',
  'contract',
  'internship',
])
export const salaryPeriod = pgEnum('salary_period', [
  'hourly',
  'monthly',
  'yearly',
])
export const skillLevel = pgEnum('skill_level', [
  'beginner',
  'working',
  'proficient',
  'expert',
])
export const interviewType = pgEnum('interview_type', [
  'phone',
  'technical',
  'onsite',
  'virtual',
])

const owned = {
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
}

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
}

export const resume = pgTable(
  'resume',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    headline: text('headline').notNull().default(''),
    summary: text('summary').notNull().default(''),
    contact: jsonb('contact')
      .$type<ContactDetails>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    templateId: text('template_id').notNull().default('ats-single'),
    headerFields: jsonb('header_fields')
      .$type<HeaderFieldVisibility>()
      .notNull()
      .default(
        sql`'{"headline":true,"location":true,"phone":true,"email":true,"links":true}'::jsonb`,
      ),
    sectionVisibility: jsonb('section_visibility')
      .$type<Record<ResumeSectionKey, boolean>>()
      .notNull()
      .default(
        sql`'{"summary":true,"contact":true,"experience":true,"education":true,"skills":true,"projects":true,"certifications":true,"languages":true}'::jsonb`,
      ),
    version: integer('version').notNull().default(1),
    lastMutationId: text('last_mutation_id'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('resume_user_unique').on(table.userId),
    check('resume_version_check', sql`${table.version} > 0`),
  ],
)

export const resumeExperience = pgTable(
  'resume_experience',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    resumeId: uuid('resume_id')
      .notNull()
      .references(() => resume.id, { onDelete: 'cascade' }),
    company: text('company').notNull().default(''),
    title: text('title').notNull().default(''),
    location: text('location'),
    startDate: text('start_date'),
    endDate: text('end_date'),
    current: boolean('current').notNull().default(false),
    description: text('description'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [
    index('resume_experience_resume_idx').on(table.resumeId, table.sortOrder),
  ],
)

export const resumeEducation = pgTable(
  'resume_education',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    resumeId: uuid('resume_id')
      .notNull()
      .references(() => resume.id, { onDelete: 'cascade' }),
    school: text('school').notNull().default(''),
    degree: text('degree'),
    field: text('field'),
    location: text('location'),
    startDate: text('start_date'),
    endDate: text('end_date'),
    gpa: text('gpa'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [
    index('resume_education_resume_idx').on(table.resumeId, table.sortOrder),
  ],
)

export const resumeProject = pgTable(
  'resume_project',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    resumeId: uuid('resume_id')
      .notNull()
      .references(() => resume.id, { onDelete: 'cascade' }),
    name: text('name').notNull().default(''),
    description: text('description'),
    techStack: jsonb('tech_stack')
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    link: text('link'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [
    index('resume_project_resume_idx').on(table.resumeId, table.sortOrder),
  ],
)

export const resumeCertification = pgTable(
  'resume_certification',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    resumeId: uuid('resume_id')
      .notNull()
      .references(() => resume.id, { onDelete: 'cascade' }),
    name: text('name').notNull().default(''),
    issuer: text('issuer'),
    issuedDate: text('issued_date'),
    link: text('link'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [
    index('resume_certification_resume_idx').on(
      table.resumeId,
      table.sortOrder,
    ),
  ],
)

export const resumeLanguage = pgTable(
  'resume_language',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    resumeId: uuid('resume_id')
      .notNull()
      .references(() => resume.id, { onDelete: 'cascade' }),
    name: text('name').notNull().default(''),
    proficiency: text('proficiency'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [
    index('resume_language_resume_idx').on(table.resumeId, table.sortOrder),
  ],
)

export const resumeSkill = pgTable(
  'resume_skill',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    resumeId: uuid('resume_id')
      .notNull()
      .references(() => resume.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    normalized: text('normalized').notNull(),
    category: text('category'),
    level: skillLevel('level'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [
    uniqueIndex('resume_skill_name_unique').on(
      table.resumeId,
      table.normalized,
    ),
  ],
)

export const company = pgTable(
  'company',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    name: text('name').notNull(),
    normalizedName: text('normalized_name').notNull(),
    website: text('website'),
    careersUrl: text('careers_url'),
    industry: text('industry'),
    size: text('size'),
    notes: text('notes'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('company_user_name_unique').on(
      table.userId,
      table.normalizedName,
    ),
  ],
)

export const jobApplication = pgTable(
  'job_application',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    companyId: uuid('company_id')
      .notNull()
      .references(() => company.id, { onDelete: 'restrict' }),
    position: text('position').notNull(),
    jobUrl: text('job_url'),
    jobDescription: text('job_description'),
    location: text('location'),
    workMode: workMode('work_mode').$type<WorkMode>(),
    employmentType: employmentType('employment_type').$type<EmploymentType>(),
    salaryMin: doublePrecision('salary_min'),
    salaryMax: doublePrecision('salary_max'),
    salaryCurrency: text('salary_currency'),
    salaryPeriod: salaryPeriod('salary_period').$type<SalaryPeriod>(),
    expectedSalary: doublePrecision('expected_salary'),
    equity: text('equity'),
    bonus: text('bonus'),
    benefits: text('benefits'),
    source: text('source'),
    appliedDate: date('applied_date', { mode: 'string' }),
    status: applicationStatus('status')
      .$type<ApplicationStatus>()
      .notNull()
      .default('saved'),
    statusChangedAt: timestamp('status_changed_at', { withTimezone: true }),
    nextFollowUpDate: date('next_follow_up_date', { mode: 'string' }),
    notes: text('notes'),
    version: integer('version').notNull().default(1),
    lastMutationId: text('last_mutation_id'),
    ...timestamps,
  },
  (table) => [
    index('job_application_user_updated_idx').on(table.userId, table.updatedAt),
    index('job_application_user_status_idx').on(table.userId, table.status),
    index('job_application_company_idx').on(table.companyId),
    index('job_application_follow_up_idx').on(
      table.userId,
      table.nextFollowUpDate,
    ),
    check(
      'job_application_salary_check',
      sql`${table.salaryMin} is null or ${table.salaryMax} is null or ${table.salaryMin} <= ${table.salaryMax}`,
    ),
    check('job_application_version_check', sql`${table.version} > 0`),
  ],
)

export const applicationStatusHistory = pgTable(
  'application_status_history',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    jobApplicationId: uuid('job_application_id')
      .notNull()
      .references(() => jobApplication.id, { onDelete: 'cascade' }),
    status: applicationStatus('status').$type<ApplicationStatus>().notNull(),
    changedAt: timestamp('changed_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    note: text('note'),
    mutationId: text('mutation_id'),
  },
  (table) => [
    index('application_status_history_job_idx').on(
      table.jobApplicationId,
      table.changedAt,
    ),
  ],
)

export const jobSkill = pgTable(
  'job_skill',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    jobApplicationId: uuid('job_application_id')
      .notNull()
      .references(() => jobApplication.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    normalized: text('normalized').notNull(),
    required: boolean('required').notNull().default(true),
    source: text('source').notNull().default('manual'),
  },
  (table) => [
    uniqueIndex('job_skill_name_unique').on(
      table.jobApplicationId,
      table.normalized,
    ),
  ],
)

export const interview = pgTable(
  'interview',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    jobApplicationId: uuid('job_application_id')
      .notNull()
      .references(() => jobApplication.id, { onDelete: 'cascade' }),
    round: integer('round').notNull(),
    type: interviewType('type').$type<InterviewType>().notNull(),
    scheduledAt: text('scheduled_at'),
    outcome: text('outcome'),
    notes: text('notes'),
  },
  (table) => [
    index('interview_job_idx').on(table.jobApplicationId, table.round),
    check('interview_round_check', sql`${table.round} > 0`),
  ],
)

export const contact = pgTable(
  'contact',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    jobApplicationId: uuid('job_application_id')
      .notNull()
      .references(() => jobApplication.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    role: text('role'),
    email: text('email'),
    phone: text('phone'),
    notes: text('notes'),
  },
  (table) => [index('contact_job_idx').on(table.jobApplicationId)],
)

export const tailoredResume = pgTable(
  'tailored_resume',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    masterResumeId: uuid('master_resume_id')
      .notNull()
      .references(() => resume.id, { onDelete: 'restrict' }),
    jobApplicationId: uuid('job_application_id').references(
      () => jobApplication.id,
      { onDelete: 'cascade' },
    ),
    name: text('name').notNull(),
    currentVersion: integer('current_version').notNull().default(0),
    lastMutationId: text('last_mutation_id'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('tailored_resume_job_unique').on(table.jobApplicationId),
    index('tailored_resume_user_updated_idx').on(table.userId, table.updatedAt),
    check('tailored_resume_version_check', sql`${table.currentVersion} >= 0`),
  ],
)

export const tailoredResumeVersion = pgTable(
  'tailored_resume_version',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ...owned,
    tailoredResumeId: uuid('tailored_resume_id')
      .notNull()
      .references(() => tailoredResume.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    data: jsonb('data').$type<TailoredResumeData>().notNull(),
    fileName: text('file_name'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('tailored_resume_version_unique').on(
      table.tailoredResumeId,
      table.version,
    ),
    check('tailored_resume_version_number_check', sql`${table.version} > 0`),
  ],
)
