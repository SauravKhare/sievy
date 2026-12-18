'use client'

import { useState } from 'react'
import { Mail, Plus, Trash2 } from 'lucide-react'

import { DataList, DataListRow } from '@/components/app/data-list'
import { Field } from '@/components/app/field'
import { Section } from '@/components/app/section'
import { FormDialog } from '@/components/app/form-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  useDeleteContact,
  useJobDetail,
  useSaveContact,
} from '@/lib/client/hooks'
import { createId } from '@/lib/id'
import type { ContactPerson } from '@/lib/types'

export function ContactsPanel({ jobId }: { jobId: string }) {
  const detail = useJobDetail(jobId)
  const contacts = detail.data?.contacts ?? []
  const saveContact = useSaveContact()
  const deleteContact = useDeleteContact()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<ContactPerson>(() => emptyContact(jobId))

  const rows = contacts.filter((row) => row.jobApplicationId === jobId)

  function openDialog() {
    setDraft(emptyContact(jobId))
    setOpen(true)
  }

  function save() {
    if (draft.name.trim().length === 0) return
    void saveContact
      .mutateAsync({
        id: jobId,
        input: { ...draft, name: draft.name.trim() },
      })
      .then(() => setOpen(false))
      .catch(() => undefined)
  }

  return (
    <Section
      title="Contacts"
      collapsible={false}
      actions={
        <Button type="button" variant="outline" size="sm" onClick={openDialog}>
          <Plus className="size-4" /> Add contact
        </Button>
      }
    >
      {rows.length === 0 ? (
        <p className="text-muted-foreground text-sm">No contacts yet.</p>
      ) : (
        <DataList>
          {rows.map((row) => (
            <DataListRow key={row.id}>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{row.name}</p>
                {row.role ? (
                  <p className="text-muted-foreground text-xs">{row.role}</p>
                ) : null}
                {row.email ? (
                  <a
                    href={`mailto:${row.email}`}
                    className="text-muted-foreground hover:text-foreground mt-1 inline-flex items-center gap-1 text-xs"
                  >
                    <Mail className="size-3" /> {row.email}
                  </a>
                ) : null}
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
                aria-label={`Remove ${row.name}`}
                onClick={() => {
                  void deleteContact.mutateAsync({ id: row.id, jobId })
                }}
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
        title="Add contact"
        submitLabel="Add contact"
        submitDisabled={draft.name.trim().length === 0}
        onSubmit={save}
      >
        <Field label="Name">
          <Input
            value={draft.name}
            onChange={(event) =>
              setDraft({ ...draft, name: event.target.value })
            }
          />
        </Field>
        <Field label="Role">
          <Input
            value={draft.role ?? ''}
            placeholder="Technical Recruiter"
            onChange={(event) =>
              setDraft({ ...draft, role: event.target.value })
            }
          />
        </Field>
        <div className="grid grid-cols-2 gap-x-4 gap-y-4">
          <Field label="Email">
            <Input
              type="email"
              value={draft.email ?? ''}
              onChange={(event) =>
                setDraft({ ...draft, email: event.target.value })
              }
            />
          </Field>
          <Field label="Phone">
            <Input
              value={draft.phone ?? ''}
              onChange={(event) =>
                setDraft({ ...draft, phone: event.target.value })
              }
            />
          </Field>
        </div>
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
    </Section>
  )
}

function emptyContact(jobId: string): ContactPerson {
  return {
    id: createId('contact'),
    jobApplicationId: jobId,
    name: '',
    role: '',
    email: '',
    phone: '',
    notes: '',
  }
}
