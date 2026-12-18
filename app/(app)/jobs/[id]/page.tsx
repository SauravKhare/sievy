import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { JobDetail } from '@/components/jobs/job-detail'
import { requireServerSession } from '@/lib/auth/server'
import { getJobDetail } from '@/lib/server/applications'
import { AppError } from '@/lib/server/errors'

export const metadata: Metadata = {
  title: 'Job — Sievy',
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const session = await requireServerSession()
  let initial
  try {
    initial = await getJobDetail(session.user.id, id)
  } catch (error) {
    if (error instanceof AppError && error.status === 404) notFound()
    throw error
  }
  return <JobDetail jobId={id} initial={initial} />
}
