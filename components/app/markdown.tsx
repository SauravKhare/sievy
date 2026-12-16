import { Fragment } from 'react'

import {
  parseMarkdown,
  safeLinkHref,
  type Block,
  type InlineSegment,
} from '@/lib/markdown'
import { cn } from '@/lib/utils'

function Inline({ segments }: { segments: InlineSegment[] }) {
  return (
    <>
      {segments.map((segment, index) => {
        let node: React.ReactNode = segment.text
        if (segment.bold) node = <strong className="font-bold">{node}</strong>
        if (segment.italic) node = <em className="italic">{node}</em>
        if (segment.underline) node = <u>{node}</u>
        if (segment.link) {
          const href = safeLinkHref(segment.link)
          if (href) {
            node = (
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                {node}
              </a>
            )
          }
        }
        return <Fragment key={index}>{node}</Fragment>
      })}
    </>
  )
}

function BlockView({ block }: { block: Block }) {
  if (block.type === 'bullet') {
    return (
      <ul>
        <li className="flex pl-[0.32em]">
          <span aria-hidden className="w-[1.05em] shrink-0">
            •
          </span>
          <span className="flex-1">
            <Inline segments={block.segments} />
          </span>
        </li>
      </ul>
    )
  }

  if (block.type === 'ordered') {
    return (
      <ol>
        <li className="flex pl-[0.32em]">
          <span aria-hidden className="w-[1.4em] shrink-0">
            {block.marker}
          </span>
          <span className="flex-1">
            <Inline segments={block.segments} />
          </span>
        </li>
      </ol>
    )
  }

  return (
    <p>
      <Inline segments={block.segments} />
    </p>
  )
}

/** Renders a markdown string using the shared block model. */
export function MarkdownText({
  value,
  className,
}: {
  value: string
  className?: string
}) {
  const blocks = parseMarkdown(value)
  if (!blocks.length) return null
  return (
    <div className={cn(className)}>
      {blocks.map((block, index) => (
        <BlockView key={index} block={block} />
      ))}
    </div>
  )
}
