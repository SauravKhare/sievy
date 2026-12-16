'use client'

import Link from 'next/link'
import { Building2, Pencil, Plus } from 'lucide-react'

import { CompanyAvatar } from '@/components/app/company-avatar'
import { EmptyState } from '@/components/app/empty-state'
import { PageHeading } from '@/components/app/page-heading'
import { Surface } from '@/components/app/surface'
import { buttonVariants } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAppStore } from '@/lib/data/store'
import { cn } from '@/lib/utils'

export function CompaniesTable() {
  const companies = useAppStore((state) => state.companies)
  const jobs = useAppStore((state) => state.jobs)

  const sorted = [...companies].sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Workspace"
        title="Companies"
        description="Reused automatically when you add a job."
        actions={
          <Link
            href="/companies/new"
            className={cn(buttonVariants({ size: 'sm' }))}
          >
            <Plus className="size-3.5" /> New company
          </Link>
        }
      />

      <Surface className="overflow-hidden">
        {sorted.length === 0 ? (
          <EmptyState
            icon={<Building2 />}
            title="No companies yet"
            description="Add a company to reuse it across applications."
            action={
              <Link
                href="/companies/new"
                className={cn(buttonVariants({ size: 'sm' }))}
              >
                <Plus className="size-3.5" /> New company
              </Link>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Name</TableHead>
                <TableHead className="hidden md:table-cell">Website</TableHead>
                <TableHead className="hidden lg:table-cell">Careers</TableHead>
                <TableHead className="hidden lg:table-cell">Industry</TableHead>
                <TableHead className="hidden xl:table-cell">Size</TableHead>
                <TableHead className="text-right">Applications</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((company) => {
                const count = jobs.filter(
                  (job) => job.companyId === company.id,
                ).length
                return (
                  <TableRow key={company.id} className="relative">
                    <TableCell className="pl-5 font-medium">
                      <Link
                        href={`/companies/${company.id}/edit`}
                        aria-label={`Edit ${company.name}`}
                        className="focus-visible:ring-ring absolute inset-0 rounded-sm focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                      />
                      <span className="flex items-center gap-2.5">
                        <CompanyAvatar name={company.name} size="sm" />
                        {company.name}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden md:table-cell">
                      {company.website || '—'}
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden lg:table-cell">
                      {company.careersUrl || '—'}
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden lg:table-cell">
                      {company.industry || '—'}
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden xl:table-cell">
                      {company.size || '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {count}
                    </TableCell>
                    <TableCell className="relative z-10 pr-5 text-right">
                      <Link
                        href={`/companies/${company.id}/edit`}
                        aria-label={`Edit ${company.name}`}
                        className={cn(
                          buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
                        )}
                      >
                        <Pencil className="size-3.5" />
                      </Link>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </Surface>
    </div>
  )
}
