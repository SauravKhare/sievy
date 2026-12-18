import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { EditorPage } from '@/components/editor/editor-page'
import { requireServerSession } from '@/lib/auth/server'
import { AppError } from '@/lib/server/errors'
import { getMasterResume } from '@/lib/server/master-resume'
import { getSeriesDetail } from '@/lib/server/tailored-resumes'

export const metadata: Metadata = {
  title: 'Tailored resume — Sievy',
}

export default async function StandaloneResumeEditorPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const session = await requireServerSession()
  let initial
  try {
    const [initialMaster, initialSeries] = await Promise.all([
      getMasterResume(session.user.id),
      getSeriesDetail(session.user.id, id),
    ])
    initial = { initialMaster, initialSeries }
  } catch (error) {
    if (error instanceof AppError && error.status === 404) notFound()
    throw error
  }
  if (initial.initialSeries.series.jobApplicationId) {
    redirect(`/editor/${initial.initialSeries.series.jobApplicationId}`)
  }
  return (
    <EditorPage
      initialMaster={initial.initialMaster}
      initialSeries={initial.initialSeries}
    />
  )
}
