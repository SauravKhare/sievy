import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { CompanyForm } from '@/components/companies/company-form'
import { requireServerSession } from '@/lib/auth/server'
import { AppError } from '@/lib/server/errors'
import { getCompany } from '@/lib/server/companies'

export const metadata: Metadata = {
  title: 'Edit company — Sievy',
}

export default async function EditCompanyPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const session = await requireServerSession()
  let company
  try {
    company = await getCompany(session.user.id, id)
  } catch (error) {
    if (error instanceof AppError && error.status === 404) notFound()
    throw error
  }
  return <CompanyForm companyId={id} initial={company} />
}
