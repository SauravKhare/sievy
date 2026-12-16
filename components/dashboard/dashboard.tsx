'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  Award,
  Bookmark,
  BriefcaseBusiness,
  CalendarClock,
  Check,
  Inbox,
  Plus,
  Send,
  Users,
} from 'lucide-react'

import { CompanyAvatar } from '@/components/app/company-avatar'
import { EmptyState } from '@/components/app/empty-state'
import { PageHeading } from '@/components/app/page-heading'
import { StatCard } from '@/components/app/stat-card'
import { StatusPill } from '@/components/app/status-pill'
import { Surface } from '@/components/app/surface'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { STATUS_LABELS, STATUS_ORDER } from '@/lib/constants'
import { useAppStore } from '@/lib/data/store'
import { effectiveAppliedDate, formatDate } from '@/lib/format'
import { hasMaster } from '@/lib/tailoring'
import type { ApplicationStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

const STAT_STATUSES: ApplicationStatus[] = [
  'saved',
  'applied',
  'heard_back',
  'interviewing',
  'offer',
]

const STATUS_ICON: Partial<Record<ApplicationStatus, React.ReactNode>> = {
  saved: <Bookmark />,
  applied: <Send />,
  heard_back: <Inbox />,
  interviewing: <Users />,
  offer: <Award />,
}

function startOfToday(): number {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
}

function followUpLabel(value: string): { text: string; overdue: boolean } {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return { text: value, overdue: false }
  const diffDays = Math.round(
    (date.getTime() - startOfToday()) / (1000 * 60 * 60 * 24),
  )
  if (diffDays === 0) return { text: 'Due today', overdue: true }
  if (diffDays < 0)
    return {
      text: `Overdue ${Math.abs(diffDays)}d`,
      overdue: true,
    }
  return { text: `In ${diffDays}d`, overdue: false }
}

export function Dashboard() {
  const router = useRouter()
  const jobs = useAppStore((state) => state.jobs)
  const companies = useAppStore((state) => state.companies)
  const master = useAppStore((state) => state.master)
  const canTailor = hasMaster(master)

  const companyName = (id: string) =>
    companies.find((company) => company.id === id)?.name ?? 'Unknown'

  const counts = STATUS_ORDER.reduce<Record<string, number>>(
    (accumulator, status) => {
      accumulator[status] = jobs.filter((job) => job.status === status).length
      return accumulator
    },
    {},
  )

  const followUps = jobs
    .filter((job) => job.nextFollowUpDate)
    .sort((a, b) =>
      (a.nextFollowUpDate ?? '').localeCompare(b.nextFollowUpDate ?? ''),
    )
    .slice(0, 5)

  const recent = [...jobs]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 6)

  if (jobs.length === 0) {
    return (
      <div className="space-y-7">
        <PageHeading
          eyebrow="Overview"
          title="Dashboard"
          description="See your whole search at a glance."
        />
        <Surface>
          <EmptyState
            icon={<BriefcaseBusiness />}
            title="No applications yet"
            description="Track a job here to tailor a resume, send it, and follow up — all in one flow."
            action={
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <Link
                  href="/jobs/new"
                  className={cn(buttonVariants({ size: 'sm' }))}
                >
                  <Plus className="size-4" /> Add your first job
                </Link>
                <Link
                  href={canTailor ? '/editor/new' : '/onboarding'}
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                  )}
                >
                  Tailor a resume without a job
                </Link>
              </div>
            }
          />
        </Surface>
      </div>
    )
  }

  return (
    <div className="animate-in fade-in-0 slide-in-from-bottom-1 space-y-7 duration-300">
      <PageHeading
        eyebrow="Overview"
        title="Dashboard"
        description="See your whole search at a glance."
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {STAT_STATUSES.map((status) => (
          <StatCard
            key={status}
            label={STATUS_LABELS[status]}
            value={counts[status] ?? 0}
            icon={STATUS_ICON[status]}
            onClick={() => router.push(`/jobs?status=${status}`)}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 2xl:grid-cols-12">
        <Surface className="min-w-0 2xl:col-span-5">
          <div className="flex items-end justify-between gap-4 p-5 sm:p-6">
            <div>
              <h2 className="text-[1.125rem] leading-snug font-semibold tracking-[-0.015em]">
                Follow-ups due
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Applications with a next follow-up date.
              </p>
            </div>
            <Link
              href="/jobs"
              className="text-brand hover:text-foreground inline-flex shrink-0 items-center gap-1.5 pb-0.5 text-sm font-medium transition-colors"
            >
              All jobs <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="px-5 pb-2 sm:px-6">
            {followUps.length === 0 ? (
              <p className="text-muted-foreground border-border/70 border-t py-6 text-sm">
                Nothing to follow up on right now.
              </p>
            ) : (
              <ul className="divide-border border-border/70 divide-y border-t">
                {followUps.map((job) => {
                  const due = followUpLabel(job.nextFollowUpDate ?? '')
                  return (
                    <li
                      key={job.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3.5"
                    >
                      <span
                        className={cn(
                          'flex size-9 shrink-0 items-center justify-center rounded-full',
                          due.overdue
                            ? 'bg-destructive/10 text-destructive'
                            : 'bg-brand-soft text-brand',
                        )}
                      >
                        <CalendarClock className="size-4" aria-hidden="true" />
                      </span>
                      <button
                        type="button"
                        onClick={() => router.push(`/jobs/${job.id}`)}
                        className="focus-visible:ring-ring min-w-[9rem] flex-1 rounded-md text-left focus-visible:ring-2 focus-visible:outline-none"
                      >
                        <span className="block truncate text-sm font-medium">
                          {companyName(job.companyId)}
                        </span>
                        <span className="text-muted-foreground block truncate text-xs">
                          {job.position}
                        </span>
                      </button>
                      <div className="ml-auto flex shrink-0 items-center gap-2">
                        <span
                          className={cn(
                            'shrink-0 rounded-full px-2.5 py-1 text-xs leading-none font-medium whitespace-nowrap tabular-nums',
                            due.overdue
                              ? 'bg-destructive/10 text-destructive'
                              : 'bg-muted text-muted-foreground',
                          )}
                        >
                          {due.text}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          className="text-muted-foreground hover:text-foreground shrink-0"
                          aria-label={`Mark follow-up done for ${companyName(job.companyId)}`}
                          onClick={() =>
                            useAppStore.getState().updateJob(job.id, {
                              nextFollowUpDate: undefined,
                            })
                          }
                        >
                          <Check className="size-3.5" aria-hidden="true" />
                          Done
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </Surface>

        <Surface className="min-w-0 overflow-hidden 2xl:col-span-7">
          <div className="flex items-end justify-between gap-4 p-5 sm:p-6">
            <div>
              <h2 className="text-[1.125rem] leading-snug font-semibold tracking-[-0.015em]">
                Recent applications
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                The last few jobs you touched.
              </p>
            </div>
            <Link
              href="/jobs"
              className="text-brand hover:text-foreground inline-flex shrink-0 items-center gap-1.5 pb-0.5 text-sm font-medium transition-colors"
            >
              View all <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="divide-border border-border/70 divide-y border-t sm:hidden">
            {recent.map((job) => (
              <button
                key={job.id}
                type="button"
                onClick={() => router.push(`/jobs/${job.id}`)}
                className="focus-visible:ring-ring flex w-full items-center gap-3 px-5 py-4 text-left focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
              >
                <CompanyAvatar name={companyName(job.companyId)} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-medium">
                    {companyName(job.companyId)}
                  </p>
                  <p className="text-muted-foreground line-clamp-2 text-sm">
                    {job.position}
                  </p>
                </div>
                <StatusPill status={job.status} />
              </button>
            ))}
          </div>

          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5 sm:pl-6">Company</TableHead>
                  <TableHead>Position</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden 2xl:table-cell">
                    Applied
                  </TableHead>
                  <TableHead className="pr-5 text-right sm:pr-6">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recent.map((job) => (
                  <TableRow key={job.id} className="group relative">
                    <TableCell className="pl-5 font-medium sm:pl-6">
                      <Link
                        href={`/jobs/${job.id}`}
                        aria-label={`Open ${job.position} at ${companyName(job.companyId)}`}
                        className="focus-visible:ring-ring absolute inset-0 rounded-sm focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                      />
                      <span className="flex items-center gap-3">
                        <CompanyAvatar
                          name={companyName(job.companyId)}
                          size="sm"
                        />
                        {companyName(job.companyId)}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-[16rem] truncate">
                      {job.position}
                    </TableCell>
                    <TableCell>
                      <StatusPill status={job.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden 2xl:table-cell">
                      {formatDate(effectiveAppliedDate(job)) || '—'}
                    </TableCell>
                    <TableCell className="relative z-10 pr-5 text-right sm:pr-6">
                      <Link
                        href={`/editor/${job.id}`}
                        className={cn(
                          buttonVariants({ variant: 'ghost', size: 'xs' }),
                          'text-brand',
                        )}
                        aria-label={`Tailor a resume for ${job.position} at ${companyName(job.companyId)}`}
                      >
                        Tailor
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Surface>
      </div>
    </div>
  )
}
