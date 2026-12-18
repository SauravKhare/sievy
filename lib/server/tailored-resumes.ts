import { and, desc, eq, inArray, sql } from 'drizzle-orm'

import { withUser, type AppTx } from '@/lib/db'
import {
  jobApplication,
  resume,
  tailoredResume,
  tailoredResumeVersion,
} from '@/lib/db/schema'
import type {
  SaveTailoredInput,
  StandaloneTailoredSummary,
  TailoredResume,
  TailoredResumeSeries,
} from '@/lib/types'

import { conflict, notFound } from './errors'

function mapSeries(
  row: typeof tailoredResume.$inferSelect,
): TailoredResumeSeries {
  return {
    id: row.id,
    userId: row.userId,
    masterResumeId: row.masterResumeId,
    jobApplicationId: row.jobApplicationId ?? undefined,
    name: row.name,
    currentVersion: row.currentVersion,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function mapVersion(
  row: typeof tailoredResumeVersion.$inferSelect,
  series: TailoredResumeSeries,
): TailoredResume {
  return {
    id: row.id,
    userId: row.userId,
    tailoredResumeId: row.tailoredResumeId,
    resumeId: series.masterResumeId,
    jobApplicationId: series.jobApplicationId,
    version: row.version,
    data: row.data,
    fileName: row.fileName ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.createdAt.toISOString(),
  }
}

async function loadSeries(
  tx: AppTx,
  userId: string,
  seriesId: string,
): Promise<{ series: TailoredResumeSeries; versions: TailoredResume[] }> {
  const [row] = await tx
    .select()
    .from(tailoredResume)
    .where(
      and(eq(tailoredResume.id, seriesId), eq(tailoredResume.userId, userId)),
    )
  if (!row) notFound('Tailored resume not found')
  const series = mapSeries(row)
  const versionRows = await tx
    .select()
    .from(tailoredResumeVersion)
    .where(
      and(
        eq(tailoredResumeVersion.tailoredResumeId, seriesId),
        eq(tailoredResumeVersion.userId, userId),
      ),
    )
    .orderBy(desc(tailoredResumeVersion.version))
  return {
    series,
    versions: versionRows.map((version) => mapVersion(version, series)),
  }
}

export async function getSeriesDetail(userId: string, seriesId: string) {
  return withUser(userId, (tx) => loadSeries(tx, userId, seriesId))
}

export async function listTailoredForJob(
  userId: string,
  jobId: string,
): Promise<TailoredResume[]> {
  return withUser(userId, async (tx) => {
    const [seriesRow] = await tx
      .select()
      .from(tailoredResume)
      .where(
        and(
          eq(tailoredResume.jobApplicationId, jobId),
          eq(tailoredResume.userId, userId),
        ),
      )
    if (!seriesRow) return []
    const series = mapSeries(seriesRow)
    const rows = await tx
      .select()
      .from(tailoredResumeVersion)
      .where(
        and(
          eq(tailoredResumeVersion.tailoredResumeId, series.id),
          eq(tailoredResumeVersion.userId, userId),
        ),
      )
      .orderBy(desc(tailoredResumeVersion.version))
    return rows.map((row) => mapVersion(row, series))
  })
}

export async function getSeriesForJob(
  userId: string,
  jobId: string,
): Promise<{
  series: TailoredResumeSeries
  versions: TailoredResume[]
} | null> {
  return withUser(userId, async (tx) => {
    const [seriesRow] = await tx
      .select()
      .from(tailoredResume)
      .where(
        and(
          eq(tailoredResume.jobApplicationId, jobId),
          eq(tailoredResume.userId, userId),
        ),
      )
    if (!seriesRow) return null
    return loadSeries(tx, userId, seriesRow.id)
  })
}

export async function listStandaloneSeries(
  userId: string,
): Promise<StandaloneTailoredSummary[]> {
  return withUser(userId, async (tx) => {
    const seriesRows = await tx
      .select()
      .from(tailoredResume)
      .where(
        and(
          eq(tailoredResume.userId, userId),
          sql`${tailoredResume.jobApplicationId} is null`,
        ),
      )
      .orderBy(desc(tailoredResume.updatedAt))
    if (!seriesRows.length) return []

    const versions = await tx
      .select()
      .from(tailoredResumeVersion)
      .where(
        and(
          eq(tailoredResumeVersion.userId, userId),
          inArray(
            tailoredResumeVersion.tailoredResumeId,
            seriesRows.map((row) => row.id),
          ),
        ),
      )
      .orderBy(desc(tailoredResumeVersion.version))

    return seriesRows.map((row) => {
      const series = mapSeries(row)
      const latest = versions.find(
        (version) => version.tailoredResumeId === series.id,
      )
      return {
        ...series,
        latestVersion: latest ? mapVersion(latest, series) : undefined,
      }
    })
  })
}

export interface SaveTailoredResult {
  series: TailoredResumeSeries
  version: TailoredResume
  versions: TailoredResume[]
}

export async function saveTailoredVersion(
  userId: string,
  input: SaveTailoredInput,
): Promise<SaveTailoredResult> {
  return withUser(userId, async (tx) => {
    // Serialize retries for the same client operation. The unique series and
    // version constraints still protect the database independently.
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${input.mutationId}, 0))`,
    )

    if (input.id) {
      const [existingVersion] = await tx
        .select()
        .from(tailoredResumeVersion)
        .where(
          and(
            eq(tailoredResumeVersion.id, input.id),
            eq(tailoredResumeVersion.userId, userId),
          ),
        )
      if (existingVersion) {
        const loaded = await loadSeries(
          tx,
          userId,
          existingVersion.tailoredResumeId,
        )
        const version = loaded.versions.find(
          (item) => item.id === existingVersion.id,
        )!
        return { ...loaded, version }
      }
    }

    let seriesRow: typeof tailoredResume.$inferSelect | undefined
    if (input.seriesId) {
      ;[seriesRow] = await tx
        .select()
        .from(tailoredResume)
        .where(
          and(
            eq(tailoredResume.id, input.seriesId),
            eq(tailoredResume.userId, userId),
          ),
        )
        .for('update')
      if (!seriesRow) notFound('Tailored resume not found')
      if (
        input.jobApplicationId &&
        seriesRow.jobApplicationId !== input.jobApplicationId
      ) {
        conflict('This tailored resume belongs to a different application')
      }
    } else if (input.jobApplicationId) {
      const [job] = await tx
        .select({ id: jobApplication.id, position: jobApplication.position })
        .from(jobApplication)
        .where(
          and(
            eq(jobApplication.id, input.jobApplicationId),
            eq(jobApplication.userId, userId),
          ),
        )
      if (!job) notFound('Application not found')
      ;[seriesRow] = await tx
        .select()
        .from(tailoredResume)
        .where(
          and(
            eq(tailoredResume.jobApplicationId, job.id),
            eq(tailoredResume.userId, userId),
          ),
        )
        .for('update')
      if (!seriesRow) {
        if ((input.expectedVersion ?? 0) !== 0) {
          conflict('The tailored resume changed in another tab or window')
        }
        const [master] = await tx
          .select({ id: resume.id })
          .from(resume)
          .where(eq(resume.userId, userId))
        if (!master) notFound('Master resume not found')
        ;[seriesRow] = await tx
          .insert(tailoredResume)
          .values({
            userId,
            masterResumeId: master.id,
            jobApplicationId: job.id,
            name: input.name?.trim() || `${job.position} resume`,
            currentVersion: 0,
          })
          .returning()
      }
    } else {
      if ((input.expectedVersion ?? 0) !== 0) {
        conflict('The tailored resume changed in another tab or window')
      }
      const [master] = await tx
        .select({ id: resume.id })
        .from(resume)
        .where(eq(resume.userId, userId))
      if (!master) notFound('Master resume not found')
      ;[seriesRow] = await tx
        .insert(tailoredResume)
        .values({
          userId,
          masterResumeId: master.id,
          name: input.name?.trim() || 'Untitled resume',
          currentVersion: 0,
        })
        .returning()
    }

    const series = mapSeries(seriesRow)
    if (seriesRow.lastMutationId === input.mutationId) {
      const loaded = await loadSeries(tx, userId, series.id)
      return { ...loaded, version: loaded.versions[0] }
    }
    if (
      input.expectedVersion !== undefined &&
      input.expectedVersion !== seriesRow.currentVersion
    ) {
      conflict('This tailored resume changed in another tab or window')
    }

    const nextVersion = seriesRow.currentVersion + 1
    const [versionRow] = await tx
      .insert(tailoredResumeVersion)
      .values({
        id: input.id,
        userId,
        tailoredResumeId: seriesRow.id,
        version: nextVersion,
        data: input.data,
        fileName: input.fileName ?? null,
      })
      .returning()

    const now = new Date()
    await tx
      .update(tailoredResume)
      .set({
        currentVersion: nextVersion,
        lastMutationId: input.mutationId,
        name: input.name?.trim() || seriesRow.name || 'Untitled resume',
        updatedAt: now,
      })
      .where(eq(tailoredResume.id, seriesRow.id))

    const loaded = await loadSeries(tx, userId, seriesRow.id)
    return {
      ...loaded,
      version: mapVersion(versionRow, loaded.series),
    }
  })
}
