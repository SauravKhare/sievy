'use client'

import { useState } from 'react'
import { FileText, Plus, Trash2 } from 'lucide-react'

import { DataList, DataListRow } from '@/components/app/data-list'
import { Field } from '@/components/app/field'
import { Surface } from '@/components/app/surface'
import { FormDialog } from '@/components/app/form-dialog'
import { SelectField } from '@/components/app/select-field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ATTACHMENT_TYPE_LABELS } from '@/lib/constants'
import { useAppStore } from '@/lib/data/store'
import { createId } from '@/lib/id'
import type { AttachmentType, JobAttachment } from '@/lib/types'

const TYPE_OPTIONS = (
  Object.keys(ATTACHMENT_TYPE_LABELS) as AttachmentType[]
).map((type) => ({ value: type, label: ATTACHMENT_TYPE_LABELS[type] }))

export function AttachmentsPanel({ jobId }: { jobId: string }) {
  const attachments = useAppStore((state) => state.attachments)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<JobAttachment>(() =>
    emptyAttachment(jobId),
  )

  const rows = attachments.filter((row) => row.jobApplicationId === jobId)

  function openDialog() {
    setDraft(emptyAttachment(jobId))
    setOpen(true)
  }

  function save() {
    if (draft.fileName.trim().length === 0) return
    useAppStore
      .getState()
      .addAttachment({ ...draft, fileName: draft.fileName.trim() })
    setOpen(false)
  }

  return (
    <Surface className="space-y-4 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Attachments</h2>
        <Button type="button" variant="outline" size="sm" onClick={openDialog}>
          <Plus className="size-3.5" /> Add attachment
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="text-muted-foreground text-sm">No attachments yet.</p>
      ) : (
        <DataList>
          {rows.map((row) => (
            <DataListRow key={row.id} className="items-center">
              <FileText className="text-muted-foreground size-4 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{row.fileName}</p>
                <p className="text-muted-foreground text-xs">
                  {ATTACHMENT_TYPE_LABELS[row.type]}
                </p>
              </div>
              <span className="text-muted-foreground hidden text-xs sm:inline">
                No file yet
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${row.fileName}`}
                onClick={() => useAppStore.getState().removeAttachment(row.id)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </DataListRow>
          ))}
        </DataList>
      )}

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Add attachment"
        description="Track documents by name. Real uploads arrive in Phase 2."
        submitLabel="Add attachment"
        submitDisabled={draft.fileName.trim().length === 0}
        onSubmit={save}
      >
        <Field label="Type">
          <SelectField
            value={draft.type}
            onChange={(value) =>
              setDraft({ ...draft, type: value as AttachmentType })
            }
            options={TYPE_OPTIONS}
          />
        </Field>
        <Field label="File name">
          <Input
            value={draft.fileName}
            placeholder="jane-doe-acme-resume-v1.pdf"
            onChange={(event) =>
              setDraft({ ...draft, fileName: event.target.value })
            }
          />
        </Field>
      </FormDialog>
    </Surface>
  )
}

function emptyAttachment(jobId: string): JobAttachment {
  return {
    id: createId('att'),
    jobApplicationId: jobId,
    type: 'resume',
    fileName: '',
  }
}
