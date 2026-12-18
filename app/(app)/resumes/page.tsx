import type { Metadata } from 'next'

import { StandaloneResumes } from '@/components/resumes/standalone-resumes'
import { requireServerSession } from '@/lib/auth/server'
import { listStandaloneSeries } from '@/lib/server/tailored-resumes'

export const metadata: Metadata = {
  title: 'Tailored resumes — Sievy',
}

export default async function ResumesPage() {
  const session = await requireServerSession()
  const initial = await listStandaloneSeries(session.user.id)
  return <StandaloneResumes initial={initial} />
}
