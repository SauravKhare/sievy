import { redirect } from 'next/navigation'

import { Wordmark } from '@/components/app/wordmark'
import { getServerSession } from '@/lib/auth/server'

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession()
  if (session) redirect('/dashboard')

  return (
    <div className="bg-background flex min-h-screen">
      <aside className="auth-night text-bone hidden w-[44%] max-w-[720px] shrink-0 flex-col justify-between p-12 lg:flex xl:p-14">
        <Wordmark className="text-bone [&_.text-brand]:text-gold w-fit text-xl" />
        <div className="max-w-md">
          <p className="text-gold text-2xs font-mono tracking-[0.14em] uppercase">
            Resume tailor and application tracker
          </p>
          <p className="font-display text-display-hero mt-5">
            Same experience.
            <em className="text-gold-soft block italic">Better light.</em>
          </p>
          <p className="text-night-muted mt-6 max-w-sm text-base leading-relaxed">
            Your experience, written once. A focused copy for every role, with
            every application in view.
          </p>
        </div>
        <p className="text-night-subtle text-2xs font-mono tracking-[0.12em] uppercase">
          Written once. Shaped for every role.
        </p>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col px-5 py-8 sm:px-8">
        <div className="lg:hidden">
          <Wordmark className="text-xl" />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[27rem]">{children}</div>
        </div>
      </main>
    </div>
  )
}
