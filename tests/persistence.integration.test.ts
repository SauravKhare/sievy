import { randomUUID } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { afterAll, describe, expect, it } from 'vitest'

import { db, withUser } from '@/lib/db'
import { resume, user } from '@/lib/db/schema'
import {
  createJob,
  changeJobStatus,
  deleteJob,
} from '@/lib/server/applications'
import { AppError } from '@/lib/server/errors'
import { getMasterResume, saveMasterResume } from '@/lib/server/master-resume'
import {
  getSeriesDetail,
  listStandaloneSeries,
  saveTailoredVersion,
} from '@/lib/server/tailored-resumes'
import { tailoredFromMaster } from '@/lib/tailoring'

const createdUsers: string[] = []

async function makeUser(label: string) {
  const id = `test-${label}-${randomUUID()}`
  await db.insert(user).values({
    id,
    name: `Test ${label}`,
    email: `${id}@example.test`,
  })
  createdUsers.push(id)
  return id
}

async function saveWithMutation(
  userId: string,
  data: Awaited<ReturnType<typeof getMasterResume>>['data'],
  expectedVersion: number,
  mutationId = randomUUID(),
) {
  return saveMasterResume(userId, { data, expectedVersion, mutationId })
}

afterAll(async () => {
  for (const id of createdUsers) {
    await db.delete(user).where(eq(user.id, id))
  }
})

describe('PostgreSQL persistence', () => {
  it('isolates users with transaction-local RLS context', async () => {
    const alice = await makeUser('alice')
    const bob = await makeUser('bob')

    const aliceMaster = await getMasterResume(alice)
    await saveWithMutation(
      alice,
      {
        ...aliceMaster.data,
        resume: { ...aliceMaster.data.resume, headline: 'Alice only' },
      },
      1,
    )

    const visibleWithoutContext = await db.execute(
      sql`select count(*)::int as count from public.resume where user_id = ${alice}`,
    )
    expect(Number(visibleWithoutContext[0]?.count)).toBe(0)

    const visibleToBob = await withUser(bob, (tx) =>
      tx.select().from(resume).where(eq(resume.userId, alice)),
    )
    expect(visibleToBob).toHaveLength(0)

    const bobMaster = await getMasterResume(bob)
    expect(bobMaster.data.resume.headline).toBe('')
    expect(bobMaster.data.resume.id).not.toBe(aliceMaster.data.resume.id)
  })

  it('autosaves master drafts in order and rejects stale versions', async () => {
    const userId = await makeUser('master')
    const initial = await getMasterResume(userId)
    const data = {
      ...initial.data,
      resume: { ...initial.data.resume, headline: 'First save' },
    }

    const mutationId = randomUUID()
    const first = await saveMasterResume(userId, {
      data,
      expectedVersion: 1,
      mutationId,
    })
    expect(first.version).toBe(2)
    expect(first.data.resume.headline).toBe('First save')

    const replay = await saveMasterResume(userId, {
      data,
      expectedVersion: 1,
      mutationId,
    })
    expect(replay.version).toBe(2)

    await expect(
      saveMasterResume(userId, {
        data: { ...data, resume: { ...data.resume, headline: 'Second' } },
        expectedVersion: 1,
        mutationId: randomUUID(),
      }),
    ).rejects.toMatchObject({ code: 'conflict' })
  })

  it('creates jobs idempotently and records status history once', async () => {
    const userId = await makeUser('jobs')
    const jobId = randomUUID()
    const input = {
      id: jobId,
      companyName: 'Acme',
      position: 'Backend Engineer',
      skills: [
        { name: 'TypeScript', required: true },
        { name: 'PostgreSQL', required: false },
      ],
    }
    const created = await createJob(userId, input)
    const replay = await createJob(userId, input)
    expect(replay.job.id).toBe(created.job.id)
    expect(created.company?.name).toBe('Acme')
    expect(created.history).toHaveLength(1)
    expect(created.skills).toHaveLength(2)

    const applied = await changeJobStatus(userId, jobId, {
      status: 'applied',
      note: 'Sent application',
      expectedVersion: created.job.version,
      mutationId: randomUUID(),
    })
    expect(applied.job.status).toBe('applied')
    expect(applied.history).toHaveLength(2)

    await expect(
      changeJobStatus(userId, jobId, {
        status: 'applied',
        note: 'Duplicate',
        expectedVersion: applied.job.version,
        mutationId: randomUUID(),
      }),
    ).rejects.toBeInstanceOf(AppError)
  })

  it('keeps tailored snapshots independent from the master and deletes the job graph', async () => {
    const userId = await makeUser('tailored')
    const initial = await getMasterResume(userId)
    const master = {
      ...initial.data,
      resume: { ...initial.data.resume, headline: 'Original master' },
    }
    const savedMaster = await saveWithMutation(userId, master, 1)
    const job = await createJob(userId, {
      companyName: 'Tailored Co',
      position: 'Engineer',
    })

    const v1 = await saveTailoredVersion(userId, {
      id: randomUUID(),
      jobApplicationId: job.job.id,
      expectedVersion: 0,
      data: tailoredFromMaster(savedMaster.data),
      fileName: 'tailored-v1.pdf',
      mutationId: randomUUID(),
    })
    expect(v1.version.version).toBe(1)

    const v2 = await saveTailoredVersion(userId, {
      id: randomUUID(),
      seriesId: v1.series.id,
      jobApplicationId: job.job.id,
      expectedVersion: 1,
      data: {
        ...tailoredFromMaster(savedMaster.data),
        headline: 'Tailored only',
      },
      fileName: 'tailored-v2.pdf',
      mutationId: randomUUID(),
    })
    expect(v2.version.version).toBe(2)
    expect(v2.versions).toHaveLength(2)

    const masterAfter = await getMasterResume(userId)
    expect(masterAfter.data.resume.headline).toBe('Original master')

    await saveWithMutation(
      userId,
      {
        ...masterAfter.data,
        resume: { ...masterAfter.data.resume, headline: 'Changed master' },
      },
      masterAfter.version,
    )
    const snapshot = await getSeriesDetail(userId, v1.series.id)
    expect(
      snapshot.versions.find((row) => row.id === v1.version.id)?.data.headline,
    ).toBe('Original master')

    await deleteJob(userId, job.job.id)
    await expect(getSeriesDetail(userId, v1.series.id)).rejects.toMatchObject({
      code: 'not_found',
    })
  })

  it('lists standalone tailored resumes as their own versioned series', async () => {
    const userId = await makeUser('standalone')
    const initial = await getMasterResume(userId)
    const saved = await saveWithMutation(userId, initial.data, 1)
    const first = await saveTailoredVersion(userId, {
      id: randomUUID(),
      expectedVersion: 0,
      name: 'Platform resume',
      data: tailoredFromMaster(saved.data),
      mutationId: randomUUID(),
    })
    await saveTailoredVersion(userId, {
      id: randomUUID(),
      seriesId: first.series.id,
      expectedVersion: 1,
      data: { ...tailoredFromMaster(saved.data), headline: 'Platform v2' },
      mutationId: randomUUID(),
    })

    const list = await listStandaloneSeries(userId)
    expect(list).toHaveLength(1)
    expect(list[0].name).toBe('Platform resume')
    expect(list[0].currentVersion).toBe(2)
    expect(list[0].latestVersion?.version).toBe(2)
  })
})
