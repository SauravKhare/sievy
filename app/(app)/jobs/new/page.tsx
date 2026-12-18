import type { Metadata } from 'next'

import { NewJobWizard } from '@/components/jobs/new-job-wizard'
import { requireServerSession } from '@/lib/auth/server'
import { getJobDetail, getJobsAndCompanies } from '@/lib/server/applications'
import { getMasterResume } from '@/lib/server/master-resume'

export const metadata: Metadata = {
  title: 'New job — Sievy',
}

export default async function NewJobPage({
  searchParams,
}: {
  searchParams: Promise<{ job?: string }>
}) {
  const { job } = await searchParams
  const session = await requireServerSession()
  const [initialMaster, { companies }, initialJob] = await Promise.all([
    getMasterResume(session.user.id),
    getJobsAndCompanies(session.user.id),
    job ? getJobDetail(session.user.id, job) : Promise.resolve(undefined),
  ])
  return (
    <NewJobWizard
      initialMaster={initialMaster}
      initialCompanies={companies}
      initialJob={initialJob}
    />
  )
}
