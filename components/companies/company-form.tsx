'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Building2 } from 'lucide-react'
import { toast } from 'sonner'

import { EmptyState } from '@/components/app/empty-state'
import { Field } from '@/components/app/field'
import { PageHeading } from '@/components/app/page-heading'
import { Section } from '@/components/app/section'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useCreateCompany, useUpdateCompany } from '@/lib/client/hooks'
import type { Company } from '@/lib/types'
import { cn } from '@/lib/utils'

interface Draft {
  name: string
  website: string
  careersUrl: string
  industry: string
  size: string
  notes: string
}

/** On-page create/edit form for a company. */
export function CompanyForm({
  companyId,
  initial,
}: {
  companyId?: string
  initial?: Company
}) {
  const router = useRouter()
  const company = initial
  const createCompany = useCreateCompany()
  const updateCompany = useUpdateCompany()
  const [draft, setDraft] = useState<Draft>(() => ({
    name: company?.name ?? '',
    website: company?.website ?? '',
    careersUrl: company?.careersUrl ?? '',
    industry: company?.industry ?? '',
    size: company?.size ?? '',
    notes: company?.notes ?? '',
  }))

  if (companyId && !company) {
    return (
      <EmptyState
        icon={<Building2 />}
        title="Company not found"
        description="It may have been deleted."
        action={
          <Link
            href="/companies"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            Back to companies
          </Link>
        }
      />
    )
  }

  function save() {
    if (!draft.name.trim()) return
    const input = {
      name: draft.name.trim(),
      website: draft.website || null,
      careersUrl: draft.careersUrl || null,
      industry: draft.industry || null,
      size: draft.size || null,
      notes: draft.notes || null,
    }
    const onSuccess = () => router.push('/companies')
    const onError = (error: unknown) =>
      toast.error(
        error instanceof Error ? error.message : 'Could not save the company.',
      )
    if (companyId) {
      updateCompany.mutate({ id: companyId, input }, { onSuccess, onError })
    } else {
      createCompany.mutate(input, { onSuccess, onError })
    }
  }

  return (
    <div className="max-w-2xl space-y-7">
      <PageHeading
        eyebrow="Workspace"
        title={companyId ? 'Edit company' : 'New company'}
        description="Companies are reused automatically when you add a job."
      />

      <Section title="Details" collapsible={false}>
        <div className="space-y-5">
          <Field label="Name" required>
            <Input
              value={draft.name}
              onChange={(event) =>
                setDraft({ ...draft, name: event.target.value })
              }
            />
          </Field>
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            <Field label="Website">
              <Input
                value={draft.website}
                placeholder="company.com"
                onChange={(event) =>
                  setDraft({ ...draft, website: event.target.value })
                }
              />
            </Field>
            <Field label="Careers URL">
              <Input
                value={draft.careersUrl}
                placeholder="company.com/jobs"
                onChange={(event) =>
                  setDraft({ ...draft, careersUrl: event.target.value })
                }
              />
            </Field>
          </div>
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            <Field label="Industry">
              <Input
                value={draft.industry}
                placeholder="Fintech"
                onChange={(event) =>
                  setDraft({ ...draft, industry: event.target.value })
                }
              />
            </Field>
            <Field label="Size">
              <Input
                value={draft.size}
                placeholder="50-200"
                onChange={(event) =>
                  setDraft({ ...draft, size: event.target.value })
                }
              />
            </Field>
          </div>
          <Field label="Notes">
            <Textarea
              rows={3}
              value={draft.notes}
              onChange={(event) =>
                setDraft({ ...draft, notes: event.target.value })
              }
            />
          </Field>
        </div>
      </Section>

      <div className="flex justify-end gap-2.5">
        <Link
          href="/companies"
          className={cn(buttonVariants({ variant: 'outline' }))}
        >
          Cancel
        </Link>
        <Button type="button" disabled={!draft.name.trim()} onClick={save}>
          {companyId ? 'Save company' : 'Add company'}
        </Button>
      </div>
    </div>
  )
}
