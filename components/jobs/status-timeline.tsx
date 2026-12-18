'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'

import { Field } from '@/components/app/field'
import { FormDialog } from '@/components/app/form-dialog'
import { Section } from '@/components/app/section'
import { SelectField } from '@/components/app/select-field'
import { StatusPill } from '@/components/app/status-pill'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { STATUS_DOT_CLASS, STATUS_LABELS, STATUS_ORDER } from '@/lib/constants'
import { useChangeJobStatus, useJobDetail } from '@/lib/client/hooks'
import { formatDateTime } from '@/lib/format'
import type { ApplicationStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

const STATUS_OPTIONS = STATUS_ORDER.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}))

export function StatusTimeline({ jobId }: { jobId: string }) {
  const detail = useJobDetail(jobId)
  const job = detail.data?.job
  const history = detail.data?.history ?? []
  const changeStatus = useChangeJobStatus()

  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<ApplicationStatus>('applied')
  const [note, setNote] = useState('')

  const entries = history
    .filter((entry) => entry.jobApplicationId === jobId)
    .sort((a, b) => a.changedAt.localeCompare(b.changedAt))

  function openDialog() {
    setStatus(job?.status ?? 'applied')
    setNote('')
    setOpen(true)
  }

  function submit() {
    if (!job || note.trim().length === 0) return
    void changeStatus
      .mutateAsync({
        id: job.id,
        status,
        note: note.trim(),
        expectedVersion: job.version,
        mutationId: crypto.randomUUID(),
      })
      .then(() => {
        toast('Status updated.')
        setOpen(false)
      })
      .catch((error) => {
        toast.error(
          error instanceof Error ? error.message : 'Could not update status.',
        )
      })
  }

  return (
    <Section
      title="Status timeline"
      collapsible={false}
      actions={
        <Button type="button" variant="outline" size="sm" onClick={openDialog}>
          <Plus className="size-4" /> Change status
        </Button>
      }
    >
      <p className="sr-only" role="status" aria-live="polite">
        {job ? `Current status: ${STATUS_LABELS[job.status]}` : ''}
      </p>

      {entries.length === 0 ? (
        <p className="text-muted-foreground text-sm">No status history yet.</p>
      ) : (
        <ol className="border-line relative space-y-5 border-l pl-5">
          {entries.map((entry) => (
            <li key={entry.id} className="relative">
              <span
                aria-hidden
                className={cn(
                  'ring-card absolute top-1 -left-[1.4375rem] size-2.5 rounded-full ring-4',
                  STATUS_DOT_CLASS[entry.status],
                )}
              />
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={entry.status} />
                <time className="text-muted-foreground text-xs">
                  {formatDateTime(entry.changedAt)}
                </time>
              </div>
              {entry.note ? (
                <p className="text-muted-foreground mt-1 text-sm">
                  {entry.note}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      )}

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Change status"
        description="Add a note so the timeline explains why it changed."
        submitLabel="Save status"
        submitDisabled={note.trim().length === 0}
        onSubmit={submit}
      >
        <Field label="New status">
          <SelectField
            value={status}
            onChange={(value) => setStatus(value as ApplicationStatus)}
            options={STATUS_OPTIONS}
          />
        </Field>
        <Field label="Note" required>
          <Textarea
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Recruiter scheduled a technical screen."
          />
        </Field>
      </FormDialog>
    </Section>
  )
}
