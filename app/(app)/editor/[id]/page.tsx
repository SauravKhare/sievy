import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { EditorPage } from '@/components/editor/editor-page'
import { requireServerSession } from '@/lib/auth/server'
import { getJobDetail } from '@/lib/server/applications'
import { AppError } from '@/lib/server/errors'
import { getMasterResume } from '@/lib/server/master-resume'
import { getSeriesForJob } from '@/lib/server/tailored-resumes'

export const metadata: Metadata = {
  title: 'Tailor resume — Sievy',
}

export default async function TailorEditorPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const session = await requireServerSession()
  let initial
  try {
    const [initialMaster, initialJob, initialSeries] = await Promise.all([
      getMasterResume(session.user.id),
      getJobDetail(session.user.id, id),
      getSeriesForJob(session.user.id, id),
    ])
    initial = { initialMaster, initialJob, initialSeries }
  } catch (error) {
    if (error instanceof AppError && error.status === 404) notFound()
    throw error
  }
  return (
    <EditorPage
      initialMaster={initial.initialMaster}
      initialJob={initial.initialJob}
      initialSeries={initial.initialSeries ?? undefined}
    />
  )
}
