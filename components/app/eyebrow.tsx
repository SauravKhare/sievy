import { cn } from '@/lib/utils'

/** A sparse uppercase micro-label. Use sparingly, one per region. */
export function Eyebrow({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="eyebrow"
      className={cn(
        'text-brand text-2xs font-mono font-medium tracking-[0.12em] uppercase',
        className,
      )}
      {...props}
    />
  )
}
