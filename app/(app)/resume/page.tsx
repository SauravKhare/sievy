import type { Metadata } from 'next'

import { MasterEditor } from '@/components/onboarding/onboarding-builder'
import { requireServerSession } from '@/lib/auth/server'
import { getMasterResume } from '@/lib/server/master-resume'

export const metadata: Metadata = {
  title: 'Master resume — Sievy',
}

export default async function ResumePage() {
  const session = await requireServerSession()
  const master = await getMasterResume(session.user.id)
  return <MasterEditor initial={master} />
}
