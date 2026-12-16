'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'

import { DataList, DataListRow } from '@/components/app/data-list'
import { DatePicker } from '@/components/app/date-picker'
import { Field } from '@/components/app/field'
import { Surface } from '@/components/app/surface'
import { FormDialog } from '@/components/app/form-dialog'
import { SelectField } from '@/components/app/select-field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { INTERVIEW_TYPE_LABELS } from '@/lib/constants'
import { useAppStore } from '@/lib/data/store'
import { formatDateTime } from '@/lib/format'
import { createId } from '@/lib/id'
import type { Interview, InterviewType } from '@/lib/types'

const TYPE_OPTIONS = (
  Object.keys(INTERVIEW_TYPE_LABELS) as InterviewType[]
).map((type) => ({ value: type, label: INTERVIEW_TYPE_LABELS[type] }))

export function InterviewsPanel({ jobId }: { jobId: string }) {
  const interviews = useAppStore((state) => state.interviews)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Interview>(() => emptyInterview(jobId))

  const rows = interviews.filter((row) => row.jobApplicationId === jobId)

  function openDialog() {
    setDraft(emptyInterview(jobId))
    setOpen(true)
  }

  function save() {
    if (!draft.type) return
    useAppStore.getState().upsertInterview(draft)
    setOpen(false)
  }

  return (
    <Surface className="space-y-4 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Interviews</h2>
        <Button type="button" variant="outline" size="sm" onClick={openDialog}>
          <Plus className="size-3.5" /> Add interview
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No interviews scheduled yet.
        </p>
      ) : (
        <DataList>
          {rows
            .slice()
            .sort((a, b) => a.round - b.round)
            .map((row) => (
              <DataListRow key={row.id}>
                <span className="bg-muted flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium">
                  R{row.round}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {INTERVIEW_TYPE_LABELS[row.type]}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {formatDateTime(row.scheduledAt) || 'Not scheduled'}
                    {row.outcome ? ` · ${row.outcome}` : ''}
                  </p>
                  {row.notes ? (
                    <p className="text-muted-foreground mt-1 text-sm">
                      {row.notes}
                    </p>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Remove interview"
                  onClick={() => useAppStore.getState().removeInterview(row.id)}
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
        title="Add interview"
        description="Track each round and its outcome."
        submitLabel="Add interview"
        onSubmit={save}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Round">
            <Input
              type="number"
              min={1}
              value={draft.round}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  round: Math.max(1, Number(event.target.value) || 1),
                })
              }
            />
          </Field>
          <Field label="Type">
            <SelectField
              value={draft.type}
              onChange={(value) =>
                setDraft({ ...draft, type: value as InterviewType })
              }
              options={TYPE_OPTIONS}
            />
          </Field>
        </div>
        <Field label="Scheduled">
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <DatePicker
              value={draft.scheduledAt?.slice(0, 10)}
              placeholder="Pick a date"
              onChange={(value) =>
                setDraft({
                  ...draft,
                  scheduledAt: value
                    ? `${value}T${draft.scheduledAt?.slice(11, 16) || '09:00'}`
                    : '',
                })
              }
            />
            <Input
              type="time"
              aria-label="Scheduled time"
              className="w-28"
              disabled={!draft.scheduledAt}
              value={draft.scheduledAt?.slice(11, 16) ?? ''}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  scheduledAt: `${(draft.scheduledAt ?? '').slice(0, 10)}T${event.target.value}`,
                })
              }
            />
          </div>
        </Field>
        <Field label="Outcome">
          <Input
            value={draft.outcome ?? ''}
            placeholder="Scheduled, Passed, Failed"
            onChange={(event) =>
              setDraft({ ...draft, outcome: event.target.value })
            }
          />
        </Field>
        <Field label="Notes">
          <Textarea
            rows={2}
            value={draft.notes ?? ''}
            onChange={(event) =>
              setDraft({ ...draft, notes: event.target.value })
            }
          />
        </Field>
      </FormDialog>
    </Surface>
  )
}

function emptyInterview(jobId: string): Interview {
  return {
    id: createId('int'),
    jobApplicationId: jobId,
    round: 1,
    type: 'phone',
    scheduledAt: '',
    outcome: '',
    notes: '',
  }
}
