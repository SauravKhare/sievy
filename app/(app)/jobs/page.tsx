import { Suspense } from 'react'
import type { Metadata } from 'next'

import { JobsList } from '@/components/jobs/jobs-list'
import { requireServerSession } from '@/lib/auth/server'
import { getJobsAndCompanies } from '@/lib/server/applications'

export const metadata: Metadata = {
  title: 'Jobs — Sievy',
}

export default async function JobsPage() {
  const session = await requireServerSession()
  const initial = await getJobsAndCompanies(session.user.id)
  return (
    <Suspense>
      <JobsList initial={initial} />
    </Suspense>
  )
}
