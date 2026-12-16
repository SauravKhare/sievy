import { cn } from '@/lib/utils'

const SURFACE =
  'bg-card ring-foreground/[0.07] shadow-card rounded-xl p-5 text-left ring-1'

/** A KPI card: label, icon, large value, optional context. */
export function StatCard({
  label,
  value,
  icon,
  hint,
  onClick,
  className,
}: {
  label: string
  value: number | string
  icon?: React.ReactNode
  hint?: string
  onClick?: () => void
  className?: string
}) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground text-sm font-medium">
          {label}
        </span>
        {icon ? (
          <span className="bg-muted/70 text-brand flex size-8 items-center justify-center rounded-lg [&_svg]:size-4">
            {icon}
          </span>
        ) : null}
      </div>
      <div className="mt-5 flex items-baseline gap-2">
        <strong className="text-[2.15rem] leading-none font-semibold tracking-[-0.035em] tabular-nums">
          {value}
        </strong>
        {hint ? (
          <span className="text-muted-foreground text-xs">{hint}</span>
        ) : null}
      </div>
    </>
  )

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          SURFACE,
          'hover:shadow-lift focus-visible:ring-ring focus-visible:ring-offset-background transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
          className,
        )}
      >
        {content}
      </button>
    )
  }

  return <div className={cn(SURFACE, className)}>{content}</div>
}
