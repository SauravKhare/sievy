'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Download, FileText, Sparkles } from 'lucide-react'
import { toast } from 'sonner'

import { EmptyState } from '@/components/app/empty-state'
import { PageHeading } from '@/components/app/page-heading'
import { ResumeStage } from '@/components/app/resume-stage'
import { Section } from '@/components/app/section'
import { StatusPill } from '@/components/app/status-pill'
import { AttachmentsPanel } from '@/components/jobs/attachments-panel'
import { ContactsPanel } from '@/components/jobs/contacts-panel'
import { InterviewsPanel } from '@/components/jobs/interviews-panel'
import { StatusTimeline } from '@/components/jobs/status-timeline'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EMPLOYMENT_TYPE_LABELS, WORK_MODE_LABELS } from '@/lib/constants'
import { useAppStore } from '@/lib/data/store'
import {
  effectiveAppliedDate,
  formatDate,
  formatSalary,
  normalizeJobUrl,
  safeJobHref,
} from '@/lib/format'
import { cn } from '@/lib/utils'

export function JobDetail({ jobId }: { jobId: string }) {
  const job = useAppStore((state) => state.jobs.find((row) => row.id === jobId))
  const companies = useAppStore((state) => state.companies)
  const tailored = useAppStore((state) => state.tailored)
  const [downloading, setDownloading] = useState(false)

  if (!job) {
    return (
      <EmptyState
        icon={<FileText />}
        title="Application not found"
        description="It may have been deleted."
        action={
          <Link
            href="/jobs"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            Back to jobs
          </Link>
        }
      />
    )
  }

  const company = companies.find((row) => row.id === job.companyId)
  const jobHref = safeJobHref(job.jobUrl)
  const jobUrlLabel = normalizeJobUrl(job.jobUrl)
  const appliedOn = effectiveAppliedDate(job)

  const versions = tailored
    .filter((row) => row.jobApplicationId === job.id)
    .sort((a, b) => b.version - a.version)
  const current = versions[0]

  async function downloadCurrent() {
    if (!current) return
    setDownloading(true)
    try {
      const { downloadResumePdf } = await import('@/lib/pdf/ats-document')
      await downloadResumePdf(
        current.data,
        current.fileName ?? `resume-v${current.version}.pdf`,
      )
      toast('PDF downloaded.')
    } catch {
      toast.error('Could not generate the PDF. Try again.')
    } finally {
      setDownloading(false)
    }
  }

  const salary = formatSalary(
    job.salaryMin,
    job.salaryMax,
    job.salaryCurrency,
    job.salaryPeriod,
  )

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8 2xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="min-w-0 space-y-7">
        <div>
          <Link
            href="/jobs"
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring mb-4 inline-flex items-center gap-1.5 rounded-md text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" /> All jobs
          </Link>
          <PageHeading
            eyebrow={company?.name ?? 'Application'}
            title={job.position}
            actions={
              <Link
                href={`/editor/${job.id}`}
                className={cn(buttonVariants({ size: 'sm' }))}
              >
                <Sparkles className="size-4" /> Tailor a new version
              </Link>
            }
          />
          <div className="text-muted-foreground mt-3 flex flex-wrap items-center gap-2.5 text-sm">
            <StatusPill status={job.status} />
            {appliedOn ? (
              <span>Applied {formatDate(appliedOn)}</span>
            ) : (
              <span>Not applied yet</span>
            )}
          </div>
        </div>

        <Tabs defaultValue="overview" className="gap-5">
          <TabsList variant="line">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="interviews">Interviews</TabsTrigger>
            <TabsTrigger value="contacts">Contacts</TabsTrigger>
            <TabsTrigger value="attachments">Attachments</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="space-y-6">
              <Section title="Role details" collapsible={false}>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 2xl:grid-cols-5">
                  <DetailRow label="Location" value={job.location} />
                  <DetailRow
                    label="Work mode"
                    value={
                      job.workMode ? WORK_MODE_LABELS[job.workMode] : undefined
                    }
                  />
                  <DetailRow
                    label="Type"
                    value={
                      job.employmentType
                        ? EMPLOYMENT_TYPE_LABELS[job.employmentType]
                        : undefined
                    }
                  />
                  <DetailRow label="Salary" value={salary} />
                  <DetailRow label="Source" value={job.source} />
                  <DetailRow
                    label="Follow-up"
                    value={formatDate(job.nextFollowUpDate)}
                  />
                  <DetailRow
                    label="Expected"
                    value={formatSalary(
                      job.expectedSalary,
                      undefined,
                      job.salaryCurrency,
                    )}
                  />
                  <DetailRow label="Equity" value={job.equity} />
                  <DetailRow label="Bonus" value={job.bonus} />
                </dl>
                {jobHref ? (
                  <a
                    href={jobHref}
                    target="_blank"
                    rel="noreferrer"
                    className="text-focus mt-5 inline-block text-sm font-medium underline-offset-4 hover:underline"
                  >
                    {jobUrlLabel}
                  </a>
                ) : null}
              </Section>

              <Section title="Job description" collapsible={false}>
                {job.jobDescription ? (
                  <div className="bg-muted/40 max-h-[28rem] max-w-[48rem] overflow-y-auto rounded-xl p-5">
                    <pre className="font-sans text-base leading-relaxed whitespace-pre-wrap">
                      {job.jobDescription}
                    </pre>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    No job description saved.
                  </p>
                )}
              </Section>

              {job.notes ? (
                <Section title="Notes" collapsible={false}>
                  <p className="text-muted-foreground max-w-[72ch] text-base leading-relaxed whitespace-pre-wrap">
                    {job.notes}
                  </p>
                </Section>
              ) : null}
            </div>
          </TabsContent>

          <TabsContent value="interviews">
            <InterviewsPanel jobId={job.id} />
          </TabsContent>

          <TabsContent value="contacts">
            <ContactsPanel jobId={job.id} />
          </TabsContent>

          <TabsContent value="attachments">
            <AttachmentsPanel jobId={job.id} />
          </TabsContent>
        </Tabs>
      </div>

      <aside className="min-w-0 space-y-6">
        <Section
          title="Tailored resume"
          collapsible={false}
          actions={
            current ? (
              <Badge variant="secondary">v{current.version}</Badge>
            ) : null
          }
        >
          {current ? (
            <div className="space-y-4">
              <ResumeStage
                data={current.data}
                label="Tailored resume preview"
                viewportClassName="p-3"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={downloading}
                  onClick={() => void downloadCurrent()}
                >
                  <Download className="size-3.5" />
                  {downloading ? 'Generating…' : 'Download'}
                </Button>
                <Link
                  href={`/editor/${job.id}`}
                  className={cn(
                    buttonVariants({ variant: 'ghost', size: 'sm' }),
                  )}
                >
                  Open editor
                </Link>
              </div>
              <p className="text-muted-foreground text-xs">
                {versions.length > 1 ? `${versions.length} versions · ` : ''}
                Updated {formatDate(current.updatedAt)}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-muted-foreground text-sm">
                No tailored resume yet.
              </p>
              <Link
                href={`/editor/${job.id}`}
                className={cn(buttonVariants({ size: 'sm' }))}
              >
                Tailor a resume
              </Link>
            </div>
          )}
        </Section>

        <Section title="Status timeline" collapsible={false}>
          <StatusTimeline jobId={job.id} />
        </Section>
      </aside>
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="mt-1 text-sm">{value || '—'}</dd>
    </div>
  )
}
