import { cn } from '@/lib/utils'

/** A single-level surface. Never nest these inside each other. */
export function Surface({
  interactive = false,
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & { interactive?: boolean }) {
  return (
    <div
      data-slot="surface"
      className={cn(
        'bg-card ring-foreground/[0.07] shadow-card rounded-xl ring-1',
        interactive &&
          'hover:shadow-lift transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
