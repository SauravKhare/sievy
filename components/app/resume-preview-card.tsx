import { ResumeStage } from '@/components/app/resume-stage'
import { Eyebrow } from '@/components/app/eyebrow'
import type { TailoredResumeData } from '@/lib/types'
import { cn } from '@/lib/utils'

/** A labelled card wrapping the resume preview (visual only). */
export function ResumePreviewCard({
  data,
  label = 'Resume preview',
  compact = false,
  className,
}: {
  data: TailoredResumeData
  label?: string
  compact?: boolean
  className?: string
}) {
  return (
    <div
      data-slot="resume-preview-card"
      className={cn(
        'bg-card ring-foreground/[0.07] shadow-card rounded-xl p-4 ring-1 sm:p-5',
        className,
      )}
    >
      <Eyebrow>{label}</Eyebrow>
      <ResumeStage
        data={data}
        compact={compact}
        label={label}
        className="mt-4"
        viewportClassName="p-3"
      />
    </div>
  )
}
