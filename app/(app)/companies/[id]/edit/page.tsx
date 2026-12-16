import type { Metadata } from 'next'

import { CompanyForm } from '@/components/companies/company-form'

export const metadata: Metadata = {
  title: 'Edit company — seewe',
}

export default async function EditCompanyPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <CompanyForm companyId={id} />
}
