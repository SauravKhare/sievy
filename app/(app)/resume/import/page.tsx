import type { Metadata } from 'next'

import { ResumeImport } from '@/components/resume/resume-import'
import { requireServerSession } from '@/lib/auth/server'
import { getMasterResume } from '@/lib/server/master-resume'

export const metadata: Metadata = {
  title: 'Import resume — Sievy',
}

export default async function ResumeImportPage() {
  const session = await requireServerSession()
  const master = await getMasterResume(session.user.id)
  return <ResumeImport initial={master} />
}
