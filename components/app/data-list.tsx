import { cn } from '@/lib/utils'

/** A hairline-divided list, used inside sections instead of nested cards. */
export function DataList({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return <ul className={cn('divide-border divide-y', className)}>{children}</ul>
}

export function DataListRow({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <li className={cn('flex items-start gap-3 py-3.5', className)}>
      {children}
    </li>
  )
}
