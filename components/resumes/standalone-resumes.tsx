'use client'

import Link from 'next/link'
import { FileText, Plus } from 'lucide-react'

import { EmptyState } from '@/components/app/empty-state'
import { PageHeading } from '@/components/app/page-heading'
import { Surface } from '@/components/app/surface'
import { buttonVariants } from '@/components/ui/button'
import { useStandaloneSeries } from '@/lib/client/hooks'
import { formatDate } from '@/lib/format'
import type { StandaloneTailoredSummary } from '@/lib/types'
import { cn } from '@/lib/utils'

export function StandaloneResumes({
  initial,
}: {
  initial: StandaloneTailoredSummary[]
}) {
  const query = useStandaloneSeries(initial)
  const resumes = query.data ?? initial

  return (
    <div className="space-y-7">
      <PageHeading
        eyebrow="Tailored resumes"
        title="Standalone resumes"
        description="Resumes you tailored without attaching them to an application."
        actions={
          <Link
            href="/editor/new"
            className={cn(buttonVariants({ size: 'sm' }))}
          >
            <Plus className="size-4" /> New resume
          </Link>
        }
      />
      <Surface>
        {resumes.length === 0 ? (
          <EmptyState
            icon={<FileText />}
            title="No standalone resumes yet"
            description="Tailor a copy of your master without linking it to a job."
            action={
              <Link href="/editor/new" className={cn(buttonVariants())}>
                <Plus className="size-4" /> New resume
              </Link>
            }
          />
        ) : (
          <ul className="divide-line divide-y">
            {resumes.map((resume) => (
              <li key={resume.id}>
                <Link
                  href={`/editor/resume/${resume.id}`}
                  className="focus-visible:ring-ring flex items-center gap-4 px-5 py-4 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset sm:px-6"
                >
                  <FileText className="text-muted-foreground size-4 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {resume.name}
                    </p>
                    <p className="text-muted-foreground mt-1 text-xs">
                      v{resume.currentVersion} · Updated{' '}
                      {formatDate(resume.updatedAt)}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Surface>
    </div>
  )
}
