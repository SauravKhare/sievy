import type { Metadata } from 'next'

import { CompanyForm } from '@/components/companies/company-form'

export const metadata: Metadata = {
  title: 'New company — Sievy',
}

export default function NewCompanyPage() {
  return <CompanyForm />
}
