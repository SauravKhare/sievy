import { cn } from '@/lib/utils'

/**
 * The page column of the app. Every route shares the same `.app-rail` as the
 * topbar; pages decide their inner reading and form measures, never the rail.
 */
export function ContentContainer({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <main className={cn('app-rail flex-1 py-6 lg:py-9', className)}>
      {children}
    </main>
  )
}
