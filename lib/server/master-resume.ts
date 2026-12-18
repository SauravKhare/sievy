import { and, asc, eq } from 'drizzle-orm'

import { withUser, type AppTx } from '@/lib/db'
import {
  resume,
  resumeCertification,
  resumeEducation,
  resumeExperience,
  resumeLanguage,
  resumeProject,
  resumeSkill,
} from '@/lib/db/schema'
import { normalizeName } from '@/lib/id'
import type {
  MasterResumeData,
  MasterResumeSnapshot,
  SaveMasterInput,
} from '@/lib/types'

import { AppError, conflict } from './errors'

function iso(value: Date | null | undefined): string {
  return (value ?? new Date()).toISOString()
}

async function loadMaster(
  tx: AppTx,
  userId: string,
): Promise<MasterResumeSnapshot> {
  let [row] = await tx.select().from(resume).where(eq(resume.userId, userId))
  if (!row) {
    await tx.insert(resume).values({ userId }).onConflictDoNothing()
    ;[row] = await tx.select().from(resume).where(eq(resume.userId, userId))
  }
  if (!row) throw new Error('Could not initialize master resume')

  const [
    experienceRows,
    educationRows,
    skillRows,
    projectRows,
    certificationRows,
    languageRows,
  ] = await Promise.all([
    tx
      .select()
      .from(resumeExperience)
      .where(eq(resumeExperience.resumeId, row.id))
      .orderBy(asc(resumeExperience.sortOrder)),
    tx
      .select()
      .from(resumeEducation)
      .where(eq(resumeEducation.resumeId, row.id))
      .orderBy(asc(resumeEducation.sortOrder)),
    tx
      .select()
      .from(resumeSkill)
      .where(eq(resumeSkill.resumeId, row.id))
      .orderBy(asc(resumeSkill.sortOrder)),
    tx
      .select()
      .from(resumeProject)
      .where(eq(resumeProject.resumeId, row.id))
      .orderBy(asc(resumeProject.sortOrder)),
    tx
      .select()
      .from(resumeCertification)
      .where(eq(resumeCertification.resumeId, row.id))
      .orderBy(asc(resumeCertification.sortOrder)),
    tx
      .select()
      .from(resumeLanguage)
      .where(eq(resumeLanguage.resumeId, row.id))
      .orderBy(asc(resumeLanguage.sortOrder)),
  ])

  const data: MasterResumeData = {
    resume: {
      id: row.id,
      userId: row.userId,
      headline: row.headline,
      summary: row.summary,
      contact: row.contact ?? {},
      templateId: row.templateId,
      headerFields: row.headerFields,
      sectionVisibility: row.sectionVisibility,
      createdAt: iso(row.createdAt),
      updatedAt: iso(row.updatedAt),
    },
    experience: experienceRows.map((item) => ({
      id: item.id,
      resumeId: item.resumeId,
      company: item.company,
      title: item.title,
      location: item.location ?? undefined,
      startDate: item.startDate ?? undefined,
      endDate: item.endDate ?? undefined,
      current: item.current,
      description: item.description ?? undefined,
      sortOrder: item.sortOrder,
    })),
    education: educationRows.map((item) => ({
      id: item.id,
      resumeId: item.resumeId,
      school: item.school,
      degree: item.degree ?? undefined,
      field: item.field ?? undefined,
      location: item.location ?? undefined,
      startDate: item.startDate ?? undefined,
      endDate: item.endDate ?? undefined,
      gpa: item.gpa ?? undefined,
      sortOrder: item.sortOrder,
    })),
    skills: skillRows.map((item) => ({
      id: item.id,
      resumeId: item.resumeId,
      name: item.name,
      normalized: item.normalized,
      category: item.category ?? undefined,
      level: item.level ?? undefined,
      sortOrder: item.sortOrder,
    })),
    projects: projectRows.map((item) => ({
      id: item.id,
      resumeId: item.resumeId,
      name: item.name,
      description: item.description ?? undefined,
      techStack: item.techStack ?? [],
      link: item.link ?? undefined,
      sortOrder: item.sortOrder,
    })),
    certifications: certificationRows.map((item) => ({
      id: item.id,
      resumeId: item.resumeId,
      name: item.name,
      issuer: item.issuer ?? undefined,
      issuedDate: item.issuedDate ?? undefined,
      link: item.link ?? undefined,
      sortOrder: item.sortOrder,
    })),
    languages: languageRows.map((item) => ({
      id: item.id,
      resumeId: item.resumeId,
      name: item.name,
      proficiency: item.proficiency ?? undefined,
      sortOrder: item.sortOrder,
    })),
  }

  return { data, version: row.version }
}

export async function getMasterResume(
  userId: string,
): Promise<MasterResumeSnapshot> {
  return withUser(userId, (tx) => loadMaster(tx, userId))
}

export async function saveMasterResume(
  userId: string,
  input: SaveMasterInput,
): Promise<MasterResumeSnapshot> {
  if (input.data.resume.userId !== userId) {
    throw new AppError('validation', 'Resume owner does not match the session')
  }

  return withUser(userId, async (tx) => {
    const [current] = await tx
      .select()
      .from(resume)
      .where(eq(resume.userId, userId))
      .for('update')
    if (!current) {
      throw new AppError('not_found', 'Master resume not found')
    }
    if (current.lastMutationId === input.mutationId) {
      return loadMaster(tx, userId)
    }
    if (current.version !== input.expectedVersion) {
      conflict('The master resume changed in another tab or window')
    }

    const normalizedSkills = new Map<
      string,
      (typeof input.data.skills)[number]
    >()
    for (const skill of input.data.skills) {
      const normalized = normalizeName(skill.name)
      if (!normalized) {
        throw new AppError('validation', 'Skill names cannot be empty')
      }
      if (normalizedSkills.has(normalized)) {
        throw new AppError('validation', `Duplicate skill: ${skill.name}`)
      }
      normalizedSkills.set(normalized, skill)
    }

    const nextVersion = current.version + 1
    const now = new Date()
    await tx
      .update(resume)
      .set({
        headline: input.data.resume.headline,
        summary: input.data.resume.summary,
        contact: input.data.resume.contact,
        templateId: input.data.resume.templateId,
        headerFields: input.data.resume.headerFields,
        sectionVisibility: input.data.resume.sectionVisibility,
        version: nextVersion,
        lastMutationId: input.mutationId,
        updatedAt: now,
      })
      .where(eq(resume.id, current.id))

    await tx
      .delete(resumeExperience)
      .where(eq(resumeExperience.resumeId, current.id))
    await tx
      .delete(resumeEducation)
      .where(eq(resumeEducation.resumeId, current.id))
    await tx.delete(resumeSkill).where(eq(resumeSkill.resumeId, current.id))
    await tx.delete(resumeProject).where(eq(resumeProject.resumeId, current.id))
    await tx
      .delete(resumeCertification)
      .where(eq(resumeCertification.resumeId, current.id))
    await tx
      .delete(resumeLanguage)
      .where(eq(resumeLanguage.resumeId, current.id))

    if (input.data.experience.length) {
      await tx.insert(resumeExperience).values(
        input.data.experience.map((item) => ({
          id: item.id,
          userId,
          resumeId: current.id,
          company: item.company,
          title: item.title,
          location: item.location ?? null,
          startDate: item.startDate ?? null,
          endDate: item.endDate ?? null,
          current: item.current,
          description: item.description ?? null,
          sortOrder: item.sortOrder,
        })),
      )
    }
    if (input.data.education.length) {
      await tx.insert(resumeEducation).values(
        input.data.education.map((item) => ({
          id: item.id,
          userId,
          resumeId: current.id,
          school: item.school,
          degree: item.degree ?? null,
          field: item.field ?? null,
          location: item.location ?? null,
          startDate: item.startDate ?? null,
          endDate: item.endDate ?? null,
          gpa: item.gpa ?? null,
          sortOrder: item.sortOrder,
        })),
      )
    }
    if (input.data.skills.length) {
      await tx.insert(resumeSkill).values(
        input.data.skills.map((item) => ({
          id: item.id,
          userId,
          resumeId: current.id,
          name: item.name.trim(),
          normalized: normalizeName(item.name),
          category: item.category ?? null,
          level: item.level ?? null,
          sortOrder: item.sortOrder,
        })),
      )
    }
    if (input.data.projects.length) {
      await tx.insert(resumeProject).values(
        input.data.projects.map((item) => ({
          id: item.id,
          userId,
          resumeId: current.id,
          name: item.name,
          description: item.description ?? null,
          techStack: item.techStack,
          link: item.link ?? null,
          sortOrder: item.sortOrder,
        })),
      )
    }
    if (input.data.certifications.length) {
      await tx.insert(resumeCertification).values(
        input.data.certifications.map((item) => ({
          id: item.id,
          userId,
          resumeId: current.id,
          name: item.name,
          issuer: item.issuer ?? null,
          issuedDate: item.issuedDate ?? null,
          link: item.link ?? null,
          sortOrder: item.sortOrder,
        })),
      )
    }
    if (input.data.languages.length) {
      await tx.insert(resumeLanguage).values(
        input.data.languages.map((item) => ({
          id: item.id,
          userId,
          resumeId: current.id,
          name: item.name,
          proficiency: item.proficiency ?? null,
          sortOrder: item.sortOrder,
        })),
      )
    }

    return loadMaster(tx, userId)
  })
}

export async function masterExists(userId: string): Promise<boolean> {
  return withUser(userId, async (tx) => {
    const [row] = await tx
      .select({ id: resume.id })
      .from(resume)
      .where(eq(resume.userId, userId))
    return Boolean(row)
  })
}

export const masterResumeModule = {
  getMasterResume,
  saveMasterResume,
}

export function assertMasterOwner(
  master: MasterResumeData,
  userId: string,
): void {
  if (master.resume.userId !== userId) {
    throw new AppError('validation', 'Invalid resume owner')
  }
}

export async function findMasterSkill(
  tx: AppTx,
  resumeId: string,
  name: string,
) {
  return tx
    .select()
    .from(resumeSkill)
    .where(
      and(
        eq(resumeSkill.resumeId, resumeId),
        eq(resumeSkill.normalized, normalizeName(name)),
      ),
    )
    .limit(1)
}
