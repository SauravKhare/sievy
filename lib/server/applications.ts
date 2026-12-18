import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm'
import type { z } from 'zod'

import { withUser, type AppTx } from '@/lib/db'
import {
  applicationStatusHistory,
  company,
  contact,
  interview,
  jobApplication,
  jobSkill,
  tailoredResume,
  tailoredResumeVersion,
} from '@/lib/db/schema'
import { normalizeName } from '@/lib/id'
import type {
  ApplicationStatus,
  ApplicationStatusHistory,
  Company,
  ContactPerson,
  Interview,
  JobApplication,
  JobDetail,
  JobSkillView,
  TailoredResume,
} from '@/lib/types'

import { ensureCompanyInTransaction } from './companies'
import { AppError, conflict, notFound } from './errors'
import type {
  contactSchemaInput,
  createJobSchema,
  interviewSchema,
  statusChangeSchema,
  updateJobSchema,
} from './validation'

export type CreateJobData = z.infer<typeof createJobSchema>
export type UpdateJobData = z.infer<typeof updateJobSchema>
export type StatusChangeData = z.infer<typeof statusChangeSchema>
export type InterviewData = z.infer<typeof interviewSchema>
export type ContactData = z.infer<typeof contactSchemaInput>

function iso(value: Date | null | undefined): string | undefined {
  return value ? value.toISOString() : undefined
}

function mapJob(row: typeof jobApplication.$inferSelect): JobApplication {
  return {
    id: row.id,
    userId: row.userId,
    companyId: row.companyId,
    position: row.position,
    jobUrl: row.jobUrl ?? undefined,
    jobDescription: row.jobDescription ?? undefined,
    location: row.location ?? undefined,
    workMode: row.workMode ?? undefined,
    employmentType: row.employmentType ?? undefined,
    salaryMin: row.salaryMin ?? undefined,
    salaryMax: row.salaryMax ?? undefined,
    salaryCurrency: row.salaryCurrency ?? undefined,
    salaryPeriod: row.salaryPeriod ?? undefined,
    expectedSalary: row.expectedSalary ?? undefined,
    equity: row.equity ?? undefined,
    bonus: row.bonus ?? undefined,
    benefits: row.benefits ?? undefined,
    source: row.source ?? undefined,
    appliedDate: row.appliedDate ?? undefined,
    status: row.status,
    statusChangedAt: iso(row.statusChangedAt),
    nextFollowUpDate: row.nextFollowUpDate ?? undefined,
    notes: row.notes ?? undefined,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function mapCompany(row: typeof company.$inferSelect): Company {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    normalizedName: row.normalizedName,
    website: row.website ?? undefined,
    careersUrl: row.careersUrl ?? undefined,
    industry: row.industry ?? undefined,
    size: row.size ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function mapHistory(
  row: typeof applicationStatusHistory.$inferSelect,
): ApplicationStatusHistory {
  return {
    id: row.id,
    jobApplicationId: row.jobApplicationId,
    status: row.status,
    changedAt: row.changedAt.toISOString(),
    note: row.note ?? undefined,
  }
}

function mapInterview(row: typeof interview.$inferSelect): Interview {
  return {
    id: row.id,
    jobApplicationId: row.jobApplicationId,
    round: row.round,
    type: row.type,
    scheduledAt: row.scheduledAt ?? undefined,
    outcome: row.outcome ?? undefined,
    notes: row.notes ?? undefined,
  }
}

function mapContact(row: typeof contact.$inferSelect): ContactPerson {
  return {
    id: row.id,
    jobApplicationId: row.jobApplicationId,
    name: row.name,
    role: row.role ?? undefined,
    email: row.email ?? undefined,
    phone: row.phone ?? undefined,
    notes: row.notes ?? undefined,
  }
}

function validateSalary(input: {
  salaryMin?: number | null
  salaryMax?: number | null
}) {
  if (
    input.salaryMin != null &&
    input.salaryMax != null &&
    input.salaryMin > input.salaryMax
  ) {
    throw new AppError('validation', 'Salary minimum cannot exceed maximum')
  }
}

function normalizedSkills(
  skills: { name: string; required: boolean }[] | undefined,
) {
  const seen = new Set<string>()
  const rows: { name: string; normalized: string; required: boolean }[] = []
  for (const skill of skills ?? []) {
    const normalized = normalizeName(skill.name)
    if (!normalized || seen.has(normalized)) continue
    seen.add(normalized)
    rows.push({
      name: skill.name.trim(),
      normalized,
      required: skill.required,
    })
  }
  return rows
}

async function loadJobDetail(
  tx: AppTx,
  userId: string,
  id: string,
): Promise<JobDetail> {
  const [jobRow] = await tx
    .select()
    .from(jobApplication)
    .where(and(eq(jobApplication.id, id), eq(jobApplication.userId, userId)))
  if (!jobRow) notFound('Application not found')

  const [
    companyRow,
    historyRows,
    interviewRows,
    contactRows,
    skillRows,
    seriesRows,
  ] = await Promise.all([
    tx
      .select()
      .from(company)
      .where(and(eq(company.id, jobRow.companyId), eq(company.userId, userId))),
    tx
      .select()
      .from(applicationStatusHistory)
      .where(
        and(
          eq(applicationStatusHistory.jobApplicationId, id),
          eq(applicationStatusHistory.userId, userId),
        ),
      )
      .orderBy(asc(applicationStatusHistory.changedAt)),
    tx
      .select()
      .from(interview)
      .where(
        and(eq(interview.jobApplicationId, id), eq(interview.userId, userId)),
      )
      .orderBy(asc(interview.round)),
    tx
      .select()
      .from(contact)
      .where(and(eq(contact.jobApplicationId, id), eq(contact.userId, userId))),
    tx
      .select()
      .from(jobSkill)
      .where(
        and(eq(jobSkill.jobApplicationId, id), eq(jobSkill.userId, userId)),
      ),
    tx
      .select()
      .from(tailoredResume)
      .where(
        and(
          eq(tailoredResume.jobApplicationId, id),
          eq(tailoredResume.userId, userId),
        ),
      ),
  ])

  const series = seriesRows[0]
  const versionRows = series
    ? await tx
        .select()
        .from(tailoredResumeVersion)
        .where(
          and(
            eq(tailoredResumeVersion.tailoredResumeId, series.id),
            eq(tailoredResumeVersion.userId, userId),
          ),
        )
        .orderBy(desc(tailoredResumeVersion.version))
    : []
  const tailored: TailoredResume[] = series
    ? versionRows.map((row) => ({
        id: row.id,
        userId: row.userId,
        tailoredResumeId: series.id,
        resumeId: series.masterResumeId,
        jobApplicationId: id,
        version: row.version,
        data: row.data,
        fileName: row.fileName ?? undefined,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.createdAt.toISOString(),
      }))
    : []

  const skills: JobSkillView[] = skillRows.map((row) => ({
    id: row.id,
    jobApplicationId: row.jobApplicationId,
    name: row.name,
    normalized: row.normalized,
    required: row.required,
    source: 'manual',
  }))

  return {
    job: mapJob(jobRow),
    company: companyRow[0] ? mapCompany(companyRow[0]) : undefined,
    history: historyRows.map(mapHistory),
    interviews: interviewRows.map(mapInterview),
    contacts: contactRows.map(mapContact),
    skills,
    tailored,
  }
}

export async function listJobs(userId: string): Promise<JobApplication[]> {
  return withUser(userId, async (tx) => {
    const rows = await tx
      .select()
      .from(jobApplication)
      .where(eq(jobApplication.userId, userId))
      .orderBy(desc(jobApplication.updatedAt))
    return rows.map(mapJob)
  })
}

export async function getJobDetail(
  userId: string,
  id: string,
): Promise<JobDetail> {
  return withUser(userId, (tx) => loadJobDetail(tx, userId, id))
}

export async function createJob(
  userId: string,
  input: CreateJobData,
): Promise<JobDetail> {
  validateSalary(input)
  return withUser(userId, async (tx) => {
    if (input.id) {
      const [existing] = await tx
        .select({ id: jobApplication.id })
        .from(jobApplication)
        .where(
          and(
            eq(jobApplication.id, input.id),
            eq(jobApplication.userId, userId),
          ),
        )
      if (existing) return loadJobDetail(tx, userId, existing.id)
    }

    const companyRow = await ensureCompanyInTransaction(
      tx,
      userId,
      input.companyName,
    )
    const status = input.status ?? 'saved'
    const now = new Date()
    const [jobRow] = await tx
      .insert(jobApplication)
      .values({
        id: input.id,
        userId,
        companyId: companyRow.id,
        position: input.position,
        jobDescription: input.jobDescription ?? null,
        jobUrl: input.jobUrl ?? null,
        location: input.location ?? null,
        workMode: input.workMode ?? null,
        employmentType: input.employmentType ?? null,
        salaryMin: input.salaryMin ?? null,
        salaryMax: input.salaryMax ?? null,
        salaryCurrency: input.salaryCurrency ?? null,
        salaryPeriod: input.salaryPeriod ?? null,
        expectedSalary: input.expectedSalary ?? null,
        equity: input.equity ?? null,
        bonus: input.bonus ?? null,
        benefits: input.benefits ?? null,
        source: input.source ?? null,
        appliedDate: input.appliedDate ?? null,
        nextFollowUpDate: input.nextFollowUpDate ?? null,
        notes: input.notes ?? null,
        status,
        statusChangedAt: now,
      })
      .returning()

    await tx.insert(applicationStatusHistory).values({
      userId,
      jobApplicationId: jobRow.id,
      status,
      changedAt: now,
      note: status === 'applied' ? 'Applied.' : undefined,
    })

    const skills = normalizedSkills(input.skills)
    if (skills.length) {
      await tx.insert(jobSkill).values(
        skills.map((skill) => ({
          userId,
          jobApplicationId: jobRow.id,
          name: skill.name,
          normalized: skill.normalized,
          required: skill.required,
        })),
      )
    }
    return loadJobDetail(tx, userId, jobRow.id)
  })
}

export async function updateJob(
  userId: string,
  input: UpdateJobData,
): Promise<JobDetail> {
  validateSalary(input)
  return withUser(userId, async (tx) => {
    const [current] = await tx
      .select()
      .from(jobApplication)
      .where(
        and(eq(jobApplication.id, input.id), eq(jobApplication.userId, userId)),
      )
      .for('update')
    if (!current) notFound('Application not found')
    if (current.lastMutationId === input.mutationId) {
      return loadJobDetail(tx, userId, current.id)
    }
    if (current.version !== input.expectedVersion) {
      conflict('This application changed in another tab or window')
    }

    let companyId = current.companyId
    if (input.companyName !== undefined) {
      const companyRow = await ensureCompanyInTransaction(
        tx,
        userId,
        input.companyName,
      )
      companyId = companyRow.id
    }

    const values: Partial<typeof jobApplication.$inferInsert> = {
      companyId,
      version: current.version + 1,
      lastMutationId: input.mutationId,
      updatedAt: new Date(),
    }
    const keys = [
      'position',
      'jobDescription',
      'jobUrl',
      'location',
      'workMode',
      'employmentType',
      'salaryMin',
      'salaryMax',
      'salaryCurrency',
      'salaryPeriod',
      'expectedSalary',
      'equity',
      'bonus',
      'benefits',
      'source',
      'appliedDate',
      'nextFollowUpDate',
      'notes',
    ] as const
    for (const key of keys) {
      if (key in input) {
        ;(values as Record<string, unknown>)[key] = input[key] ?? null
      }
    }
    if (input.status !== undefined) values.status = input.status

    await tx
      .update(jobApplication)
      .set(values)
      .where(eq(jobApplication.id, current.id))

    if (input.skills !== undefined) {
      await tx.delete(jobSkill).where(eq(jobSkill.jobApplicationId, current.id))
      const rows = normalizedSkills(input.skills)
      if (rows.length) {
        await tx.insert(jobSkill).values(
          rows.map((skill) => ({
            userId,
            jobApplicationId: current.id,
            name: skill.name,
            normalized: skill.normalized,
            required: skill.required,
          })),
        )
      }
    }
    return loadJobDetail(tx, userId, current.id)
  })
}

export async function deleteJob(userId: string, id: string): Promise<void> {
  return withUser(userId, async (tx) => {
    const deleted = await tx
      .delete(jobApplication)
      .where(and(eq(jobApplication.id, id), eq(jobApplication.userId, userId)))
      .returning({ id: jobApplication.id })
    if (!deleted.length) notFound('Application not found')
  })
}

export async function changeJobStatus(
  userId: string,
  id: string,
  input: StatusChangeData,
): Promise<JobDetail> {
  return withUser(userId, async (tx) => {
    const [current] = await tx
      .select()
      .from(jobApplication)
      .where(and(eq(jobApplication.id, id), eq(jobApplication.userId, userId)))
      .for('update')
    if (!current) notFound('Application not found')
    if (current.lastMutationId === input.mutationId) {
      return loadJobDetail(tx, userId, id)
    }
    if (
      input.expectedVersion !== undefined &&
      input.expectedVersion !== current.version
    ) {
      conflict('This application changed in another tab or window')
    }
    if (current.status === input.status) {
      throw new AppError('validation', 'Choose a different status')
    }

    const now = new Date()
    const today = now.toISOString().slice(0, 10)
    await tx
      .update(jobApplication)
      .set({
        status: input.status,
        statusChangedAt: now,
        appliedDate:
          current.appliedDate ?? (input.status === 'saved' ? null : today),
        version: current.version + 1,
        lastMutationId: input.mutationId,
        updatedAt: now,
      })
      .where(eq(jobApplication.id, id))

    await tx.insert(applicationStatusHistory).values({
      userId,
      jobApplicationId: id,
      status: input.status,
      changedAt: now,
      note: input.note?.trim() || undefined,
      mutationId: input.mutationId,
    })
    return loadJobDetail(tx, userId, id)
  })
}

export async function upsertInterview(
  userId: string,
  input: InterviewData,
): Promise<JobDetail> {
  return withUser(userId, async (tx) => {
    const [job] = await tx
      .select({ id: jobApplication.id })
      .from(jobApplication)
      .where(
        and(
          eq(jobApplication.id, input.jobApplicationId),
          eq(jobApplication.userId, userId),
        ),
      )
    if (!job) notFound('Application not found')

    let updated = false
    if (input.id) {
      const rows = await tx
        .update(interview)
        .set({
          round: input.round,
          type: input.type,
          scheduledAt: input.scheduledAt ?? null,
          outcome: input.outcome ?? null,
          notes: input.notes ?? null,
        })
        .where(and(eq(interview.id, input.id), eq(interview.userId, userId)))
        .returning()
      updated = rows.length > 0
    }
    if (!updated) {
      await tx.insert(interview).values({
        id: input.id,
        userId,
        jobApplicationId: input.jobApplicationId,
        round: input.round,
        type: input.type,
        scheduledAt: input.scheduledAt ?? null,
        outcome: input.outcome ?? null,
        notes: input.notes ?? null,
      })
    }
    return loadJobDetail(tx, userId, input.jobApplicationId)
  })
}

export async function removeInterview(
  userId: string,
  id: string,
): Promise<void> {
  return withUser(userId, async (tx) => {
    const deleted = await tx
      .delete(interview)
      .where(and(eq(interview.id, id), eq(interview.userId, userId)))
      .returning({ jobApplicationId: interview.jobApplicationId })
    if (!deleted.length) notFound('Interview not found')
  })
}

export async function upsertContact(
  userId: string,
  input: ContactData,
): Promise<JobDetail> {
  return withUser(userId, async (tx) => {
    const [job] = await tx
      .select({ id: jobApplication.id })
      .from(jobApplication)
      .where(
        and(
          eq(jobApplication.id, input.jobApplicationId),
          eq(jobApplication.userId, userId),
        ),
      )
    if (!job) notFound('Application not found')

    let updated = false
    if (input.id) {
      const rows = await tx
        .update(contact)
        .set({
          name: input.name,
          role: input.role ?? null,
          email: input.email ?? null,
          phone: input.phone ?? null,
          notes: input.notes ?? null,
        })
        .where(and(eq(contact.id, input.id), eq(contact.userId, userId)))
        .returning()
      updated = rows.length > 0
    }
    if (!updated) {
      await tx.insert(contact).values({
        id: input.id,
        userId,
        jobApplicationId: input.jobApplicationId,
        name: input.name,
        role: input.role ?? null,
        email: input.email ?? null,
        phone: input.phone ?? null,
        notes: input.notes ?? null,
      })
    }
    return loadJobDetail(tx, userId, input.jobApplicationId)
  })
}

export async function removeContact(userId: string, id: string): Promise<void> {
  return withUser(userId, async (tx) => {
    const deleted = await tx
      .delete(contact)
      .where(and(eq(contact.id, id), eq(contact.userId, userId)))
      .returning({ id: contact.id })
    if (!deleted.length) notFound('Contact not found')
  })
}

export interface DashboardCounts {
  counts: Record<ApplicationStatus, number>
  total: number
  followUps: JobApplication[]
  recent: JobApplication[]
  companies: Company[]
  jobs: JobApplication[]
}

export async function getDashboard(userId: string): Promise<DashboardCounts> {
  return withUser(userId, async (tx) => {
    const [countRows, recentRows, followUpRows, companyRows] =
      await Promise.all([
        tx
          .select({
            status: jobApplication.status,
            count: sql<number>`count(*)::int`,
          })
          .from(jobApplication)
          .where(eq(jobApplication.userId, userId))
          .groupBy(jobApplication.status),
        tx
          .select()
          .from(jobApplication)
          .where(eq(jobApplication.userId, userId))
          .orderBy(desc(jobApplication.updatedAt))
          .limit(6),
        tx
          .select()
          .from(jobApplication)
          .where(
            and(
              eq(jobApplication.userId, userId),
              sql`${jobApplication.nextFollowUpDate} is not null`,
            ),
          )
          .orderBy(asc(jobApplication.nextFollowUpDate))
          .limit(5),
        tx
          .select()
          .from(company)
          .where(eq(company.userId, userId))
          .orderBy(asc(company.name)),
      ])
    const counts: Record<ApplicationStatus, number> = {
      saved: 0,
      applied: 0,
      heard_back: 0,
      interviewing: 0,
      rejected: 0,
      offer: 0,
    }
    for (const row of countRows) counts[row.status] = Number(row.count)
    const jobs = recentRows.map(mapJob)
    return {
      counts,
      total: Object.values(counts).reduce((sum, value) => sum + value, 0),
      followUps: followUpRows.map(mapJob),
      recent: jobs,
      companies: companyRows.map(mapCompany),
      jobs,
    }
  })
}

export async function getJobsAndCompanies(
  userId: string,
): Promise<{ jobs: JobApplication[]; companies: Company[] }> {
  return withUser(userId, async (tx) => {
    const [jobRows, companyRows] = await Promise.all([
      tx
        .select()
        .from(jobApplication)
        .where(eq(jobApplication.userId, userId))
        .orderBy(desc(jobApplication.updatedAt)),
      tx
        .select()
        .from(company)
        .where(eq(company.userId, userId))
        .orderBy(asc(company.name)),
    ])
    return {
      jobs: jobRows.map(mapJob),
      companies: companyRows.map(mapCompany),
    }
  })
}

export async function getJobsByIds(
  userId: string,
  ids: string[],
): Promise<JobApplication[]> {
  if (!ids.length) return []
  return withUser(userId, async (tx) => {
    const rows = await tx
      .select()
      .from(jobApplication)
      .where(
        and(eq(jobApplication.userId, userId), inArray(jobApplication.id, ids)),
      )
    return rows.map(mapJob)
  })
}
