import { cn } from '@/lib/utils'

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        'flex flex-col items-center justify-center gap-5 px-6 py-20 text-center',
        className,
      )}
    >
      {icon ? (
        <span className="bg-brand-soft text-brand ring-brand/15 flex size-14 items-center justify-center rounded-2xl ring-1 [&_svg]:size-6">
          {icon}
        </span>
      ) : null}
      <div className="space-y-2">
        <h3 className="font-display text-[1.9rem] leading-tight font-normal tracking-[-0.015em]">
          {title}
        </h3>
        {description ? (
          <p className="text-muted-foreground mx-auto max-w-md text-base leading-relaxed">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  )
}
