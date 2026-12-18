import type { Metadata } from 'next'

import { Dashboard } from '@/components/dashboard/dashboard'
import { requireServerSession } from '@/lib/auth/server'
import { getDashboard } from '@/lib/server/applications'
import { getMasterResume } from '@/lib/server/master-resume'
import { hasMaster } from '@/lib/tailoring'

export const metadata: Metadata = {
  title: 'Dashboard — Sievy',
}

export default async function DashboardPage() {
  const session = await requireServerSession()
  const [initial, master] = await Promise.all([
    getDashboard(session.user.id),
    getMasterResume(session.user.id),
  ])
  return <Dashboard initial={initial} canTailor={hasMaster(master.data)} />
}
