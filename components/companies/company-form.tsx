'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Building2 } from 'lucide-react'

import { EmptyState } from '@/components/app/empty-state'
import { Field } from '@/components/app/field'
import { PageHeading } from '@/components/app/page-heading'
import { Section } from '@/components/app/section'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useAppStore } from '@/lib/data/store'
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
export function CompanyForm({ companyId }: { companyId?: string }) {
  const router = useRouter()
  const company = useAppStore((state) =>
    companyId ? state.companies.find((row) => row.id === companyId) : undefined,
  )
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
    const store = useAppStore.getState()
    const patch = {
      name: draft.name.trim(),
      website: draft.website || undefined,
      careersUrl: draft.careersUrl || undefined,
      industry: draft.industry || undefined,
      size: draft.size || undefined,
      notes: draft.notes || undefined,
    }
    if (companyId) {
      store.updateCompany(companyId, patch)
    } else {
      const created = store.createCompany(draft.name.trim())
      store.updateCompany(created.id, patch)
    }
    router.push('/companies')
  }

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeading
        eyebrow="Workspace"
        title={companyId ? 'Edit company' : 'New company'}
        description="Companies are reused automatically when you add a job."
        actions={
          <Link
            href="/companies"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            Cancel
          </Link>
        }
      />

      <Section title="Details" collapsible={false}>
        <div className="space-y-3">
          <Field label="Name" required>
            <Input
              value={draft.name}
              onChange={(event) =>
                setDraft({ ...draft, name: event.target.value })
              }
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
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
          <div className="grid gap-3 sm:grid-cols-2">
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

      <div className="flex justify-end gap-2">
        <Link
          href="/companies"
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
        >
          Cancel
        </Link>
        <Button
          type="button"
          size="sm"
          disabled={!draft.name.trim()}
          onClick={save}
        >
          {companyId ? 'Save company' : 'Add company'}
        </Button>
      </div>
    </div>
  )
}
