'use client'

import { useId, useRef, useState } from 'react'

import { ResumePaper } from '@/components/app/resume-paper'
import type { TailoredResumeData } from '@/lib/types'

export interface HeroResumeVariant {
  company: string
  role: string
  focus: string
  data: TailoredResumeData
}

/**
 * Landing hero demo: a real, selectable resume sheet that changes with the
 * target company. The paper is the same component used in the editor, so the
 * preview is proof of the product rather than a mockup.
 */
export function HeroPreview({ variants }: { variants: HeroResumeVariant[] }) {
  const [active, setActive] = useState(0)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const baseId = useId()
  const current = variants[active]

  const select = (index: number) => {
    const next = (index + variants.length) % variants.length
    setActive(next)
    tabRefs.current[next]?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        event.preventDefault()
        select(active + 1)
        break
      case 'ArrowLeft':
      case 'ArrowUp':
        event.preventDefault()
        select(active - 1)
        break
      case 'Home':
        event.preventDefault()
        select(0)
        break
      case 'End':
        event.preventDefault()
        select(variants.length - 1)
        break
    }
  }

  return (
    <div className="landing-demo">
      <div className="landing-demo-bar">
        <span className="landing-demo-label">Tailored for</span>
        <div
          className="landing-demo-tabs"
          role="tablist"
          aria-label="Example tailored resumes"
        >
          {variants.map((variant, index) => {
            const selected = index === active
            return (
              <button
                key={variant.company}
                ref={(node) => {
                  tabRefs.current[index] = node
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${index}`}
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                className="landing-demo-tab"
                title={`${variant.company} — ${variant.role}`}
                onClick={() => setActive(index)}
                onKeyDown={onKeyDown}
              >
                {variant.company}
              </button>
            )
          })}
        </div>
      </div>

      <div className="landing-demo-context" aria-live="polite">
        <strong key={current.company}>{current.role}</strong>
        <span key={`${current.company}-focus`}>{current.focus}</span>
      </div>

      <div className="landing-demo-stage">
        <div className="landing-demo-glow" aria-hidden="true" />
        <div
          key={current.company}
          id={`${baseId}-panel`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${active}`}
          className="landing-paper-holder"
        >
          <ResumePaper data={current.data} className="landing-paper" />
          <div className="landing-paper-sheen" aria-hidden="true" />
        </div>
      </div>

      <p className="landing-demo-note">
        Live preview · same facts, different emphasis
      </p>
    </div>
  )
}
