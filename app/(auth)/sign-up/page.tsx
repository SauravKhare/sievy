import { Suspense } from 'react'
import type { Metadata } from 'next'

import { AuthForm } from '@/components/auth/auth-form'

export const metadata: Metadata = {
  title: 'Create account — Sievy',
  description:
    'Create your Sievy account, add your experience, and tailor a resume for every role.',
}

export default function SignUpPage() {
  return (
    <Suspense>
      <AuthForm mode="sign-up" />
    </Suspense>
  )
}
