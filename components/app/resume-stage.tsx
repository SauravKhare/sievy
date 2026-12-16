import { ResumePaper } from '@/components/app/resume-paper'
import type { TailoredResumeData } from '@/lib/types'
import { cn } from '@/lib/utils'

/**
 * The shared resume presentation surface: warm linen mat, white paper, and
 * the scroll viewport that holds it.
 *
 * Visual styles and scrolling live on separate elements. The outer mat may clip
 * its rounded corners; the inner viewport owns scrolling, so no utility class
 * has to fight an unlayered `overflow: hidden` rule.
 */
export function ResumeStage({
  data,
  variant = 'static',
  compact = false,
  label = 'Resume preview',
  className,
  viewportClassName,
  sheetClassName,
  paperClassName,
}: {
  data: TailoredResumeData
  variant?: 'static' | 'inline' | 'modal'
  compact?: boolean
  label?: string
  className?: string
  viewportClassName?: string
  sheetClassName?: string
  paperClassName?: string
}) {
  const scrollable = variant !== 'static'

  return (
    <div
      data-slot="resume-stage"
      className={cn(
        'resume-stage',
        variant === 'inline' && 'resume-stage--inline',
        variant === 'modal' && 'resume-stage--modal',
        className,
      )}
    >
      <div
        data-slot="resume-stage-viewport"
        className={cn(
          'resume-stage__viewport',
          scrollable && 'resume-stage__viewport--scroll',
          variant === 'modal' && 'resume-stage__viewport--modal',
          viewportClassName,
        )}
        {...(scrollable
          ? { tabIndex: 0, role: 'region' as const, 'aria-label': label }
          : {})}
      >
        <div className={cn('resume-stage__sheet', sheetClassName)}>
          <ResumePaper
            data={data}
            compact={compact}
            className={cn('resume-stage__paper', paperClassName)}
          />
        </div>
      </div>
    </div>
  )
}
