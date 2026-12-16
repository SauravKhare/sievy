'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authClient } from '@/lib/auth/auth-client'
import { safeNextPath } from '@/lib/auth/redirect'
import { cn } from '@/lib/utils'

type Mode = 'sign-in' | 'sign-up'
type FieldName = 'name' | 'email' | 'password' | 'confirm'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_MIN = 8
const PASSWORD_MAX = 128

interface AuthRequestError {
  status?: number
  code?: string
  message?: string
}

function isRateLimited(error: AuthRequestError): boolean {
  return (
    error.status === 429 ||
    error.code === 'TOO_MANY_REQUESTS' ||
    /too many/i.test(error.message ?? '')
  )
}

function signInErrorMessage(error: AuthRequestError): string {
  if (isRateLimited(error)) {
    return 'Too many attempts. Wait a minute and try again.'
  }
  if (!error.status || error.status >= 500) {
    return 'Could not sign you in right now. Try again.'
  }
  // Always use the same message for unknown email, wrong password, or any
  // other credential failure so account existence is not revealed.
  return 'Email or password is incorrect.'
}

function signUpErrorMessage(error: AuthRequestError): string {
  if (isRateLimited(error)) {
    return 'Too many attempts. Wait a minute and try again.'
  }
  if (!error.status || error.status >= 500) {
    return 'Could not create your account right now. Try again.'
  }
  return 'Check your details and try again.'
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const isSignUp = mode === 'sign-up'
  const justRegistered = !isSignUp && searchParams.get('registered') === '1'

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function validateField(field: FieldName, value: string) {
    let message = ''
    if (field === 'name' && isSignUp && value.trim().length === 0) {
      message = 'Enter your name.'
    }
    if (field === 'email' && !EMAIL_RE.test(value.trim())) {
      message = 'Enter a valid email address.'
    }
    if (
      field === 'password' &&
      (value.length < PASSWORD_MIN || value.length > PASSWORD_MAX)
    ) {
      message = `Use ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`
    }
    if (field === 'confirm' && value !== password) {
      message = 'Passwords do not match.'
    }
    setErrors((prev) => ({ ...prev, [field]: message }))
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setFormError('')

    const nextErrors: Record<string, string> = {}
    if (isSignUp && name.trim().length === 0) {
      nextErrors.name = 'Enter your name.'
    }
    if (!EMAIL_RE.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
      nextErrors.password = `Use ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`
    }
    if (isSignUp && confirm !== password) {
      nextErrors.confirm = 'Passwords do not match.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      if (isSignUp) {
        const { error } = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
        })
        if (error) {
          setFormError(signUpErrorMessage(error as AuthRequestError))
          return
        }
        // With autoSignIn disabled, Better Auth returns the same success
        // response for new and existing emails. Sign in explicitly.
        router.replace('/sign-in?registered=1')
        return
      }

      const { error } = await authClient.signIn.email({
        email: email.trim(),
        password,
        rememberMe: true,
      })
      if (error) {
        setFormError(signInErrorMessage(error as AuthRequestError))
        return
      }

      const fallback = justRegistered ? '/onboarding' : '/dashboard'
      const destination = safeNextPath(searchParams.get('next'), fallback)
      router.replace(destination)
      router.refresh()
    } catch {
      setFormError(
        'Could not reach the authentication service. Check your connection and try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bg-card ring-foreground/[0.07] shadow-card rounded-2xl p-7 ring-1 sm:p-9">
      <div>
        <p className="text-brand text-2xs flex items-center gap-2 font-mono tracking-[0.12em] uppercase">
          <span aria-hidden className="bg-gold size-1.5 rounded-full" />
          {isSignUp ? 'Create account' : 'Sign in'}
        </p>
        <h1 className="font-display mt-2.5 text-[2.35rem] leading-[1.05] font-normal tracking-[-0.015em]">
          {isSignUp ? 'Create your account' : 'Welcome back'}
        </h1>
        <p className="text-muted-foreground mt-2.5 text-base leading-relaxed">
          {isSignUp
            ? 'Start tailoring with one master resume.'
            : 'Pick up where you left off.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-7 grid gap-5">
        {justRegistered ? (
          <p
            role="status"
            className="border-brand/20 bg-brand-soft/60 text-foreground rounded-lg border px-3.5 py-2.5 text-sm"
          >
            If that email is available, your account is ready. Sign in to
            continue.
          </p>
        ) : null}

        {isSignUp ? (
          <div className="grid gap-2">
            <Label htmlFor="name" className="text-foreground/85 text-xs">
              Name
            </Label>
            <Input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Your name"
              value={name}
              aria-invalid={Boolean(errors.name)}
              onChange={(event) => setName(event.target.value)}
              onBlur={(event) => validateField('name', event.target.value)}
            />
            {errors.name ? (
              <p role="alert" className="text-destructive text-xs">
                {errors.name}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-2">
          <Label htmlFor="email" className="text-foreground/85 text-xs">
            Email
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            spellCheck={false}
            placeholder="you@example.com"
            value={email}
            aria-invalid={Boolean(errors.email)}
            onChange={(event) => setEmail(event.target.value)}
            onBlur={(event) => validateField('email', event.target.value)}
          />
          {errors.email ? (
            <p role="alert" className="text-destructive text-xs">
              {errors.email}
            </p>
          ) : null}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="password" className="text-foreground/85 text-xs">
            Password
          </Label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            placeholder={`At least ${PASSWORD_MIN} characters`}
            value={password}
            aria-invalid={Boolean(errors.password)}
            onChange={(event) => setPassword(event.target.value)}
            onBlur={(event) => validateField('password', event.target.value)}
          />
          {errors.password ? (
            <p role="alert" className="text-destructive text-xs">
              {errors.password}
            </p>
          ) : null}
        </div>

        {isSignUp ? (
          <div className="grid gap-2">
            <Label htmlFor="confirm" className="text-foreground/85 text-xs">
              Confirm password
            </Label>
            <PasswordInput
              id="confirm"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={confirm}
              aria-invalid={Boolean(errors.confirm)}
              onChange={(event) => setConfirm(event.target.value)}
              onBlur={(event) => validateField('confirm', event.target.value)}
            />
            {errors.confirm ? (
              <p role="alert" className="text-destructive text-xs">
                {errors.confirm}
              </p>
            ) : null}
          </div>
        ) : null}

        {formError ? (
          <p
            role="alert"
            className="border-destructive/30 bg-destructive/5 text-destructive rounded-lg border px-3.5 py-2.5 text-sm"
          >
            {formError}
          </p>
        ) : null}

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
          {isSignUp
            ? submitting
              ? 'Creating account…'
              : 'Create account'
            : submitting
              ? 'Signing in…'
              : 'Sign in'}
          {!submitting ? <ArrowRight className="size-4" /> : null}
        </Button>
      </form>

      <p className="text-muted-foreground mt-6 text-center text-sm">
        {isSignUp ? 'Already have an account?' : 'New to seewe?'}{' '}
        <Link
          href={isSignUp ? '/sign-in' : '/sign-up'}
          className="text-brand font-medium underline-offset-4 hover:underline"
        >
          {isSignUp ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </div>
  )
}

function PasswordInput({
  className,
  ...props
}: React.ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? 'text' : 'password'}
        className={cn('pr-11', className)}
      />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:outline-none"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}
