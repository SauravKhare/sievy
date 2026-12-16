'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { useAppStore } from '@/lib/data/store'

/**
 * Blocks store-backed screens until the authenticated user's local workspace
 * has hydrated. It also rejects state owned by a different user, so a previous
 * session's in-memory workspace is never rendered for the next account.
 */
export function StoreGate({
  userId,
  children,
  fallback,
}: {
  userId: string
  children: React.ReactNode
  fallback?: React.ReactNode
}) {
  const ready = useAppStore(
    (state) => state.hydrated && state.activeUserId === userId,
  )

  if (!ready) return <>{fallback ?? <StoreSkeleton />}</>
  return <>{children}</>
}

function StoreSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading your data…</span>
      <div className="space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-7 w-64" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-24 rounded-md" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-md" />
    </div>
  )
}
