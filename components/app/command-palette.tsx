'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Building2,
  BriefcaseBusiness,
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
import { useSessionUser } from '@/components/auth/session-provider'
import { useAppStore } from '@/lib/data/store'

export function CommandPalette() {
  const router = useRouter()
  const user = useSessionUser()
  const [open, setOpen] = useState(false)
  const storeReady = useAppStore(
    (state) => state.hydrated && state.activeUserId === user.id,
  )
  const jobs = useAppStore((state) => state.jobs)
  const companies = useAppStore((state) => state.companies)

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

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={!storeReady}
        className="text-muted-foreground hover:bg-muted/60 hover:text-foreground focus-visible:ring-ring border-input bg-card/60 flex h-10 items-center gap-2.5 rounded-lg border px-3 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 md:w-[22rem]"
      >
        <Search className="size-4" aria-hidden="true" />
        <span className="hidden md:inline">Search jobs, companies…</span>
        <kbd className="bg-muted/70 text-2xs hidden rounded-md border px-1.5 py-0.5 font-mono leading-none md:ml-auto md:inline">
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
          <CommandGroup heading="Jobs">
            {(storeReady ? jobs : []).map((job) => (
              <CommandItem
                key={job.id}
                value={`${job.position} ${companyName(job.companyId)} ${job.id}`}
                onSelect={() => run(`/jobs/${job.id}`)}
              >
                <BriefcaseBusiness />
                <span className="truncate">{job.position}</span>
                <span className="text-muted-foreground ml-auto truncate text-xs">
                  {companyName(job.companyId)}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Companies">
            {(storeReady ? companies : []).map((company) => (
              <CommandItem
                key={company.id}
                value={`${company.name} ${company.id}`}
                onSelect={() =>
                  run(`/jobs?q=${encodeURIComponent(company.name)}`)
                }
              >
                <Building2 />
                {company.name}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Go to">
            <CommandItem onSelect={() => run('/dashboard')}>
              <LayoutDashboard /> Dashboard
            </CommandItem>
            <CommandItem onSelect={() => run('/jobs')}>
              <BriefcaseBusiness /> Jobs
            </CommandItem>
            <CommandItem onSelect={() => run('/resume')}>
              <FileText /> Master resume
            </CommandItem>
            <CommandItem onSelect={() => run('/companies')}>
              <ListChecks /> Companies
            </CommandItem>
            <CommandItem onSelect={() => run('/settings')}>
              <Settings /> Settings
            </CommandItem>
            <CommandItem onSelect={() => run('/jobs/new')}>
              <Plus /> New job / resume
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  )
}
