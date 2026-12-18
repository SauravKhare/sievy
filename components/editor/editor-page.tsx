'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ChevronDown, Download, FileText } from 'lucide-react'
import { toast } from 'sonner'

import { EmptyState } from '@/components/app/empty-state'
import { Field } from '@/components/app/field'
import { TailoringEditor } from '@/components/editor/tailoring-editor'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { useJobDetail, useSaveTailored } from '@/lib/client/hooks'
import { createId } from '@/lib/id'
import { formatDate } from '@/lib/format'
import { hasMaster, tailoredFromMaster } from '@/lib/tailoring'
import type {
  JobDetail,
  MasterResumeSnapshot,
  TailoredResume,
  TailoredResumeData,
  TailoredSeriesDetail,
} from '@/lib/types'
import { cn } from '@/lib/utils'

export function EditorPage({
  initialMaster,
  initialJob,
  initialSeries,
}: {
  initialMaster: MasterResumeSnapshot
  initialJob?: JobDetail
  initialSeries?: TailoredSeriesDetail
}) {
  const router = useRouter()
  const master = initialMaster.data
  const jobId = initialJob?.job.id
  const standalone = !jobId
  const jobQuery = useJobDetail(jobId ?? '', initialJob, Boolean(jobId))
  const job = jobQuery.data?.job
  const company = jobQuery.data?.company
  const saveTailored = useSaveTailored()

  const initialVersions = initialSeries?.versions ?? []
  const [seriesId, setSeriesId] = useState<string | undefined>(
    initialSeries?.series.id,
  )
  const [seriesName, setSeriesName] = useState(
    initialSeries?.series.name ??
      `Resume · ${formatDate(new Date().toISOString())}`,
  )
  const [versions, setVersions] = useState<TailoredResume[]>(initialVersions)
  const latest = initialVersions[0]
  const [currentVersion, setCurrentVersion] = useState(
    initialSeries?.series.currentVersion ?? 0,
  )
  const [data, setData] = useState<TailoredResumeData>(() =>
    latest ? structuredClone(latest.data) : tailoredFromMaster(master),
  )
  const [version, setVersion] = useState(latest?.version ?? 0)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [pendingHref, setPendingHref] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [fileName, setFileName] = useState(() => {
    if (latest?.fileName) return latest.fileName
    if (standalone) return 'resume.pdf'
    const base = company?.name ?? job?.position ?? 'resume'
    return `${base.toLowerCase().replace(/\s+/g, '-')}-resume.pdf`
  })

  useEffect(() => {
    if (!dirty && !saving) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, saving])

  useEffect(() => {
    if (!dirty) return
    function onClick(event: MouseEvent) {
      if (!event.cancelable || event.defaultPrevented || event.button !== 0)
        return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return
      const anchor = (event.target as HTMLElement | null)?.closest('a')
      if (!anchor) return
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return
      const target = new URL(anchor.href, window.location.href)
      if (target.origin !== window.location.origin) return
      if (
        target.pathname === window.location.pathname &&
        target.search === window.location.search
      )
        return
      event.preventDefault()
      setPendingHref(`${target.pathname}${target.search}${target.hash}`)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [dirty])

  if (!hasMaster(master)) {
    return (
      <EmptyState
        icon={<FileText />}
        title="Build your master resume first"
        description="Tailoring copies your master, so it needs to exist before you can tailor a resume."
        action={
          <Link
            href="/onboarding"
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            Build your master
          </Link>
        }
      />
    )
  }

  if (jobId && !job) {
    return (
      <EmptyState
        icon={<FileText />}
        title="Application not found"
        description="It may have been deleted."
        action={
          <Link
            href="/jobs"
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            Back to jobs
          </Link>
        }
      />
    )
  }

  const editorSkills = jobId
    ? (jobQuery.data?.skills ?? []).map((row) => ({
        name: row.name,
        required: row.required,
      }))
    : []

  function update(next: TailoredResumeData) {
    setData(next)
    setDirty(true)
  }

  function loadVersion(id: string) {
    const target = versions.find((row) => row.id === id)
    if (!target) return
    setData(structuredClone(target.data))
    setVersion(target.version)
    setFileName(target.fileName ?? fileName)
    setDirty(false)
    toast(`Loaded v${target.version}. Use Save to create a new version.`)
  }

  async function save(): Promise<TailoredResumeData | null> {
    if (!dirty && version > 0) return data
    if (saving) return null
    setSaving(true)
    try {
      const result = await saveTailored.mutateAsync({
        id: createId(),
        seriesId,
        jobApplicationId: jobId,
        expectedVersion: currentVersion,
        data,
        fileName,
        name: seriesName,
        mutationId: crypto.randomUUID(),
      })
      setSeriesId(result.series.id)
      setSeriesName(result.series.name)
      setVersions(result.versions)
      setCurrentVersion(result.series.currentVersion)
      setVersion(result.version.version)
      setData(result.version.data)
      setDirty(false)
      if (!jobId) {
        router.replace(`/editor/resume/${result.series.id}`)
      }
      toast(`Saved as v${result.version.version}.`)
      return result.version.data
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Could not save this version. Your changes are still here.',
      )
      return null
    } finally {
      setSaving(false)
    }
  }

  async function download() {
    setDialogOpen(false)
    setGenerating(true)
    try {
      const saved = await save()
      if (!saved) return
      const { downloadResumePdf } = await import('@/lib/pdf/ats-document')
      await downloadResumePdf(saved, fileName)
      toast('PDF downloaded.')
    } catch {
      toast.error('Could not generate the PDF. Try again.')
    } finally {
      setGenerating(false)
    }
  }

  const contextLabel = standalone
    ? seriesName
    : `${company?.name ?? 'Application'} — ${job?.position ?? ''}`

  return (
    <div className="space-y-7">
      <div className="bg-glass border-line shadow-card sticky top-20 z-20 flex flex-wrap items-center gap-3 rounded-xl border px-4 py-2.5 backdrop-blur-md">
        <Link
          href={standalone ? '/resumes' : `/jobs/${jobId}`}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex items-center gap-1.5 rounded-md text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" /> Back
        </Link>
        <span className="min-w-0 truncate text-base font-medium">
          {contextLabel}
        </span>

        {version > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                buttonVariants({ variant: 'outline', size: 'xs' }),
                'gap-1',
              )}
            >
              v{version}
              <ChevronDown className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Versions</DropdownMenuLabel>
              {versions.map((row) => (
                <DropdownMenuItem
                  key={row.id}
                  onClick={() => loadVersion(row.id)}
                >
                  v{row.version} · {row.fileName ?? 'resume.pdf'}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <span className="text-muted-foreground border-line rounded-full border px-2.5 py-1 text-xs leading-none">
            Draft
          </span>
        )}

        <span className="text-muted-foreground hidden text-sm sm:inline">
          {dirty
            ? 'Unsaved changes'
            : saving
              ? 'Saving…'
              : version > 0
                ? `Saved v${version}`
                : 'Not saved yet'}
        </span>

        <div className="ml-auto flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="hidden lg:inline-flex"
            onClick={() => void save()}
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Save'}
          </Button>
          <Button
            type="button"
            className="hidden lg:inline-flex"
            onClick={() => setDialogOpen(true)}
            disabled={generating || saving}
          >
            <Download className="size-4" /> Download
          </Button>
        </div>
      </div>

      <TailoringEditor
        data={data}
        onChange={update}
        jd={job?.jobDescription}
        jobSkills={editorSkills}
        master={master}
      />

      <div className="bg-glass-strong border-line shadow-lift sticky bottom-4 z-20 flex items-center gap-2.5 rounded-xl border p-2.5 backdrop-blur-md lg:hidden">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          onClick={() => void save()}
          disabled={saving}
        >
          {saving ? 'Saving…' : 'Save'}
        </Button>
        <Button
          type="button"
          className="flex-1"
          onClick={() => setDialogOpen(true)}
          disabled={generating || saving}
        >
          <Download className="size-4" /> Download
        </Button>
      </div>

      <Dialog
        open={Boolean(pendingHref)}
        onOpenChange={(open) => {
          if (!open) setPendingHref(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard unsaved changes?</DialogTitle>
            <DialogDescription>
              This resume has changes that are not saved as a version yet.
              Leaving now discards them.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingHref(null)}
            >
              Stay here
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                const href = pendingHref
                setPendingHref(null)
                if (href) router.push(href)
              }}
            >
              Discard and leave
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Download resume</DialogTitle>
            <DialogDescription>
              Saves your changes as a new version, then downloads the PDF.
              {standalone
                ? ' This resume is not attached to an application.'
                : ''}
            </DialogDescription>
          </DialogHeader>
          <Field label="File name">
            <Input
              value={fileName}
              onChange={(event) => setFileName(event.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={() => void download()}>
              <Download className="size-4" /> Download
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
