import { MarkdownText } from '@/components/app/markdown'
import {
  buildResumeVisual,
  type ResumeHeader,
  type VisualEntry,
  type VisualSection,
} from '@/lib/resume'
import { parseInline } from '@/lib/markdown'
import type { HeaderFieldVisibility, TailoredResumeData } from '@/lib/types'
import { cn } from '@/lib/utils'

/**
 * DOM replica of the single-column Liberation Serif resume template. Used for
 * every on-screen preview so what the user sees matches the exported PDF.
 */

function RichText({ value }: { value: string }) {
  const segments = parseInline(value)
  if (segments.length === 1 && !segments[0].bold && !segments[0].italic) {
    return <>{value}</>
  }
  return (
    <>
      {segments.map((segment, index) => {
        let node: React.ReactNode = segment.text
        if (segment.bold) node = <strong className="font-bold">{node}</strong>
        if (segment.italic) node = <em className="italic">{node}</em>
        if (segment.underline) node = <u>{node}</u>
        return <span key={index}>{node}</span>
      })}
    </>
  )
}

function Entry({ entry }: { entry: VisualEntry }) {
  const hasHeadRow = Boolean(entry.lead || entry.leadRight)
  const hasSubRow = Boolean(entry.sub || entry.subRight)

  return (
    <div className="mb-[0.24em]">
      {hasHeadRow ? (
        <div className="flex items-baseline justify-between gap-[1em]">
          <span className="text-[1.02em] font-bold">{entry.lead}</span>
          {entry.leadRight ? (
            <span className="shrink-0 text-right text-[0.97em]">
              {entry.leadRight}
            </span>
          ) : null}
        </div>
      ) : null}
      {hasSubRow ? (
        <div className="flex items-baseline justify-between gap-[1em]">
          <span className="text-[0.97em] italic">{entry.sub}</span>
          {entry.subRight ? (
            <span className="shrink-0 text-right text-[0.97em] italic">
              {entry.subRight}
            </span>
          ) : null}
        </div>
      ) : null}
      {entry.inline ? (
        <p>
          <span className="font-bold">{entry.inline.label}:</span>{' '}
          <span>{entry.inline.value}</span>
        </p>
      ) : null}
      {entry.markdown ? <MarkdownText value={entry.markdown} /> : null}
      {entry.lines?.map((line, index) => (
        <p key={index}>
          <RichText value={line} />
        </p>
      ))}
    </div>
  )
}

function Section({ section }: { section: VisualSection }) {
  return (
    <section className="mb-[0.76em]">
      <h5 className="border-b border-black pb-[0.1em] text-[1.12em] font-bold tracking-[0.045em] uppercase">
        {section.heading}
      </h5>
      <div className="mt-[0.42em]">
        {section.entries.map((entry, index) => (
          <Entry key={index} entry={entry} />
        ))}
      </div>
    </section>
  )
}

function Header({
  header,
  fields,
}: {
  header: ResumeHeader
  fields: HeaderFieldVisibility
}) {
  const links = fields.links ? header.links.join(' | ') : ''
  const hasTopRow =
    Boolean(header.name) || (fields.phone && Boolean(header.phone))
  const hasSecondRow =
    (fields.headline && Boolean(header.headline)) ||
    (fields.email && Boolean(header.email))
  const showLocation = fields.location && Boolean(header.location)

  return (
    <header className="mb-[0.9em]">
      {hasTopRow ? (
        <div className="flex items-baseline justify-between gap-[1em]">
          <span className="text-[2.14em] leading-none font-bold">
            {header.name}
          </span>
          {fields.phone && header.phone ? (
            <span className="shrink-0 text-right text-[0.97em]">
              Mobile: {header.phone}
            </span>
          ) : null}
        </div>
      ) : null}
      {hasSecondRow ? (
        <div className="mt-[0.3em] flex items-baseline justify-between gap-[1em]">
          <span className="text-[1.07em] italic">
            {[
              fields.headline ? header.headline : '',
              showLocation ? header.location : '',
            ]
              .filter(Boolean)
              .join(' | ')}
          </span>
          {fields.email && header.email ? (
            <span className="shrink-0 text-right text-[0.97em]">
              Email: {header.email}
            </span>
          ) : null}
        </div>
      ) : null}
      {links ? <p className="mt-[0.25em] text-[0.93em]">{links}</p> : null}
    </header>
  )
}

export function ResumePaper({
  data,
  className,
  compact = false,
}: {
  data: TailoredResumeData
  className?: string
  compact?: boolean
}) {
  const doc = buildResumeVisual(data, { compact })

  return (
    <article
      data-slot="resume-paper"
      style={{ containerType: 'inline-size' }}
      className={cn(
        'overflow-hidden bg-white font-serif text-black shadow-[0_1px_3px_rgba(0,0,0,0.12)] ring-1 ring-black/10',
        className,
      )}
    >
      <div
        className="aspect-[210/297] w-full p-[7.7%] text-[1em] leading-[1.36]"
        style={{ fontSize: 'clamp(4px, 1.68cqw, 13px)' }}
      >
        <Header header={doc.header} fields={doc.headerFields} />
        {doc.sections.map((section) => (
          <Section key={section.key} section={section} />
        ))}
      </div>
    </article>
  )
}
