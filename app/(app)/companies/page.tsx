import type { Metadata } from 'next'

import { CompaniesTable } from '@/components/companies/companies-table'
import { requireServerSession } from '@/lib/auth/server'
import { getJobsAndCompanies } from '@/lib/server/applications'

export const metadata: Metadata = {
  title: 'Companies — Sievy',
}

export default async function CompaniesPage() {
  const session = await requireServerSession()
  const initial = await getJobsAndCompanies(session.user.id)
  return <CompaniesTable initial={initial} />
}
