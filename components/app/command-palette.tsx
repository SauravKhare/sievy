'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Building2,
  BriefcaseBusiness,
  FileStack,
  FileText,
  LayoutDashboard,
  ListChecks,
  Plus,
  Search,
  Settings,
} from 'lucide-react'

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { useJobsData } from '@/lib/client/hooks'

export function CommandPalette() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const jobsQuery = useJobsData()
  const jobs = jobsQuery.data?.jobs ?? []
  const companies = jobsQuery.data?.companies ?? []
  const storeReady = !jobsQuery.isPending

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        if (!storeReady) return
        setOpen((value) => !value)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [storeReady])

  const run = useCallback(
    (href: string) => {
      setOpen(false)
      router.push(href)
    },
    [router],
  )

  const companyName = (id: string) =>
    companies.find((company) => company.id === id)?.name ?? 'Unknown'

  const visibleJobs = storeReady ? jobs : []
  const visibleCompanies = storeReady ? companies : []
  const hasEntityGroups = visibleJobs.length > 0 || visibleCompanies.length > 0

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={!storeReady}
        className="text-muted-foreground hover:bg-hover hover:text-foreground focus-visible:ring-ring border-input bg-field flex h-10 items-center gap-2.5 rounded-lg border px-3 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 md:w-[22rem]"
      >
        <Search className="size-4" aria-hidden="true" />
        <span className="hidden md:inline">Search jobs, companies…</span>
        <kbd className="bg-subtle border-line text-2xs hidden rounded-md border px-1.5 py-0.5 font-mono leading-none md:ml-auto md:inline">
          ⌘K
        </kbd>
      </button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Search"
        description="Jump to a job, company, or page."
      >
        <CommandInput placeholder="Search jobs, companies…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>

          {visibleJobs.length > 0 ? (
            <CommandGroup heading="Jobs">
              {visibleJobs.map((job) => (
                <CommandItem
                  key={job.id}
                  value={`${job.position} ${companyName(job.companyId)} ${job.id}`}
                  onSelect={() => run(`/jobs/${job.id}`)}
                >
                  <BriefcaseBusiness aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">
                    {job.position}
                  </span>
                  <span className="text-muted-foreground max-w-[40%] shrink-0 truncate text-xs">
                    {companyName(job.companyId)}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}

          {visibleJobs.length > 0 && visibleCompanies.length > 0 ? (
            <CommandSeparator />
          ) : null}

          {visibleCompanies.length > 0 ? (
            <CommandGroup heading="Companies">
              {visibleCompanies.map((company) => (
                <CommandItem
                  key={company.id}
                  value={`${company.name} ${company.id}`}
                  onSelect={() =>
                    run(`/jobs?q=${encodeURIComponent(company.name)}`)
                  }
                >
                  <Building2 aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">
                    {company.name}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}

          {hasEntityGroups ? <CommandSeparator /> : null}

          <CommandGroup heading="Go to">
            <CommandItem onSelect={() => run('/dashboard')}>
              <LayoutDashboard aria-hidden="true" /> Dashboard
            </CommandItem>
            <CommandItem onSelect={() => run('/jobs')}>
              <BriefcaseBusiness aria-hidden="true" /> Jobs
            </CommandItem>
            <CommandItem onSelect={() => run('/resume')}>
              <FileText aria-hidden="true" /> Master resume
            </CommandItem>
            <CommandItem onSelect={() => run('/resumes')}>
              <FileStack aria-hidden="true" /> Tailored resumes
            </CommandItem>
            <CommandItem onSelect={() => run('/companies')}>
              <ListChecks aria-hidden="true" /> Companies
            </CommandItem>
            <CommandItem onSelect={() => run('/settings')}>
              <Settings aria-hidden="true" /> Settings
            </CommandItem>
            <CommandItem onSelect={() => run('/jobs/new')}>
              <Plus aria-hidden="true" /> New job / resume
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  )
}
