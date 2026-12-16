'use client'

import { useState } from 'react'
import { Maximize2, X } from 'lucide-react'

import { Eyebrow } from '@/components/app/eyebrow'
import { ResumeStage } from '@/components/app/resume-stage'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import type { TailoredResumeData } from '@/lib/types'
import { cn } from '@/lib/utils'

/**
 * The sticky live-preview rail shared by the master and tailoring editors.
 * The inline mat scrolls inside its own bounded viewport on desktop and flows
 * naturally with the page on mobile. "Expand" opens a larger, read-only
 * proofreading view with a fixed header and one scrolling body.
 */
export function PreviewAside({
  data,
  caption = 'Updates as you type',
  className,
}: {
  data: TailoredResumeData
  caption?: string
  className?: string
}) {
  const [expanded, setExpanded] = useState(false)

  return (
    <>
      <aside
        className={cn('min-w-0 lg:sticky lg:top-20 lg:self-start', className)}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <Eyebrow className="flex items-center gap-2">
            <span aria-hidden className="bg-gold size-1.5 rounded-full" />
            Live preview
          </Eyebrow>
          <div className="flex items-center gap-2.5">
            <span className="text-muted-foreground hidden text-xs sm:inline">
              {caption}
            </span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => setExpanded(true)}
              aria-label="Expand resume preview"
            >
              <Maximize2 className="size-3.5" aria-hidden="true" />
              Expand
            </Button>
          </div>
        </div>
        <ResumeStage
          variant="inline"
          data={data}
          label="Live resume preview"
          viewportClassName="p-3 sm:p-5"
          sheetClassName="mx-auto w-full max-w-[36rem]"
        />
      </aside>

      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent
          showCloseButton={false}
          overlayClassName="bg-night/35 backdrop-blur-sm"
          className="bg-background text-foreground ring-border shadow-lift flex h-[min(94svh,60rem)] w-[min(96vw,64rem)] max-w-none flex-col gap-0 overflow-hidden rounded-2xl p-0 text-sm sm:max-w-none sm:p-0"
        >
          <DialogTitle className="sr-only">Resume preview</DialogTitle>
          <DialogDescription className="sr-only">
            A larger, read-only view of the same live resume preview.
          </DialogDescription>

          <div className="border-border/70 flex shrink-0 items-center justify-between gap-4 border-b px-5 py-4 sm:px-7 sm:py-5">
            <div className="min-w-0">
              <Eyebrow className="flex items-center gap-2">
                <span aria-hidden className="bg-gold size-1.5 rounded-full" />
                Live preview
              </Eyebrow>
              <p className="font-display text-foreground mt-1 truncate text-[1.9rem] leading-tight">
                Your resume, up close
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setExpanded(false)}
              aria-label="Close resume preview"
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring shrink-0"
            >
              <X className="size-[18px]" aria-hidden="true" />
            </Button>
          </div>

          <div className="flex min-h-0 flex-1 p-3 sm:p-5">
            <ResumeStage
              variant="modal"
              data={data}
              label="Expanded resume preview"
              viewportClassName="p-3 sm:p-7"
              sheetClassName="mx-auto w-full max-w-[48rem]"
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
