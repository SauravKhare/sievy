import type { Metadata } from 'next'

import { CompaniesTable } from '@/components/companies/companies-table'

export const metadata: Metadata = {
  title: 'Companies — Sievy',
}

export default function CompaniesPage() {
  return <CompaniesTable />
}
