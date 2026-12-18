import Link from 'next/link'

import { Button } from '@/components/ui/button'

export default function AppNotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-brand text-2xs font-mono font-medium tracking-[0.1em] uppercase">
        404
      </p>
      <h1 className="font-display text-subtitle font-normal">
        We couldn’t find that
      </h1>
      <p className="text-muted-foreground max-w-sm text-sm">
        The job, company, or page you’re looking for isn’t here.
      </p>
      <Button render={<Link href="/dashboard" />}>Back to dashboard</Button>
    </div>
  )
}
