'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check } from 'lucide-react'
import { toast } from 'sonner'

import { Field } from '@/components/app/field'
import { PageHeading } from '@/components/app/page-heading'
import { Section } from '@/components/app/section'
import {
  useSessionUser,
  userInitials,
} from '@/components/auth/session-provider'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { authClient } from '@/lib/auth/auth-client'

export function Settings() {
  const router = useRouter()
  const user = useSessionUser()
  const [name, setName] = useState(user.name)
  const [saving, setSaving] = useState(false)

  async function saveProfile() {
    const trimmed = name.trim()
    if (!trimmed || saving) return
    setSaving(true)
    try {
      const { error } = await authClient.updateUser({ name: trimmed })
      if (error) {
        toast.error('Could not save your profile. Try again.')
        return
      }
      setName(trimmed)
      toast('Profile saved.')
      router.refresh()
    } catch {
      toast.error('Could not save your profile. Try again.')
    } finally {
      setSaving(false)
    }
  }

  const profileChanged = name.trim() !== user.name && name.trim().length > 0

  return (
    <div className="space-y-7">
      <PageHeading
        eyebrow="Workspace"
        title="Settings"
        description="Profile, resume template, and your data."
      />

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <Section
            title="Profile"
            description="How your name appears across the app."
            collapsible={false}
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <Avatar size="lg" className="size-12">
                <AvatarFallback>{userInitials(user)}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 items-start gap-x-5 gap-y-4 sm:grid-cols-2">
                <Field label="Name">
                  <Input
                    value={name}
                    autoComplete="name"
                    onChange={(event) => setName(event.target.value)}
                  />
                </Field>
                <Field
                  label="Email"
                  hint="Email changes are not available yet."
                >
                  <Input
                    type="email"
                    value={user.email}
                    readOnly
                    className="text-muted-foreground bg-muted/40"
                  />
                </Field>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <Button
                type="button"
                disabled={saving || !profileChanged}
                onClick={() => void saveProfile()}
              >
                {saving ? 'Saving…' : 'Save profile'}
              </Button>
            </div>
          </Section>

          <Section
            title="Privacy and data"
            description="Your account and sign-in are handled by Better Auth. Resume and job data currently stay in this browser under your account. Cloud sync, data export, and account deletion are not available yet."
            collapsible={false}
          />
        </div>

        <div className="space-y-6">
          <Section
            title="Resume template"
            description="One ATS-safe template for now."
            collapsible={false}
          >
            <div className="bg-muted/40 border-border/70 flex items-center gap-4 rounded-xl border p-4">
              <span className="bg-card text-brand ring-border flex h-14 w-11 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold ring-1">
                ATS
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-base font-medium">ATS single column</p>
                <p className="text-muted-foreground mt-0.5 text-sm">
                  Plain, parseable, and predictable.
                </p>
              </div>
              <span className="text-brand inline-flex shrink-0 items-center gap-1.5 text-sm font-medium">
                <Check className="size-4" /> Selected
              </span>
            </div>
            <p className="text-muted-foreground mt-3 text-sm">
              More templates soon.
            </p>
          </Section>
        </div>
      </div>
    </div>
  )
}
