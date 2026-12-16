/**
 * A small, self-contained markdown subset shared by the DOM preview, the
 * editor, and the PDF renderer. Keeping one parser guarantees the three never
 * disagree about formatting.
 *
 * Supported:
 * - inline: `**bold**`, `*italic*` / `_italic_`, `__underline__`, `[text](url)`
 * - blocks: paragraphs, `- ` bullets, `1. ` ordered items
 *
 * Anything else is treated as literal text.
 */

export interface InlineSegment {
  text: string
  bold: boolean
  italic: boolean
  underline: boolean
  link?: string
}

export type Block =
  | { type: 'paragraph'; segments: InlineSegment[] }
  | { type: 'bullet'; segments: InlineSegment[] }
  | { type: 'ordered'; marker: string; segments: InlineSegment[] }

const BULLET_RE = /^\s*[-*+]\s+(.*)$/
const ORDERED_RE = /^\s*(\d+)[.)]\s+(.*)$/

const INLINE_RE =
  /\*\*([^*]+?)\*\*|__([^_]+?)__|\*([^*\n]+?)\*|_([^_\n]+?)_|\[([^\]]+)\]\(([^)\s]+)\)/g

function plain(text: string): InlineSegment {
  return { text, bold: false, italic: false, underline: false }
}

/** Parses inline emphasis and links out of a single line of text. */
export function parseInline(value: string): InlineSegment[] {
  const segments: InlineSegment[] = []
  let lastIndex = 0

  for (const match of value.matchAll(INLINE_RE)) {
    const start = match.index ?? 0
    if (start > lastIndex) segments.push(plain(value.slice(lastIndex, start)))

    if (match[1] !== undefined) {
      segments.push({
        text: match[1],
        bold: true,
        italic: false,
        underline: false,
      })
    } else if (match[2] !== undefined) {
      segments.push({
        text: match[2],
        bold: false,
        italic: false,
        underline: true,
      })
    } else if (match[3] !== undefined || match[4] !== undefined) {
      segments.push({
        text: match[3] ?? match[4] ?? '',
        bold: false,
        italic: true,
        underline: false,
      })
    } else if (match[5] !== undefined) {
      segments.push({
        text: match[5],
        bold: false,
        italic: false,
        underline: false,
        link: match[6],
      })
    }

    lastIndex = start + match[0].length
  }

  if (lastIndex < value.length) segments.push(plain(value.slice(lastIndex)))
  return segments.length ? segments : [plain(value)]
}

/** Splits markdown into paragraph and list blocks. */
export function parseMarkdown(value: string): Block[] {
  const blocks: Block[] = []

  for (const rawLine of (value ?? '').split('\n')) {
    const line = rawLine.trimEnd()
    if (!line.trim()) continue

    const ordered = ORDERED_RE.exec(line)
    if (ordered) {
      blocks.push({
        type: 'ordered',
        marker: `${ordered[1]}.`,
        segments: parseInline(ordered[2]),
      })
      continue
    }

    const bullet = BULLET_RE.exec(line)
    if (bullet) {
      blocks.push({ type: 'bullet', segments: parseInline(bullet[1]) })
      continue
    }

    blocks.push({ type: 'paragraph', segments: parseInline(line) })
  }

  return blocks
}

/** Flattens markdown to plain text, keeping list markers. */
export function markdownToPlain(value: string): string {
  return parseMarkdown(value)
    .map((block) => {
      const text = block.segments.map((segment) => segment.text).join('')
      if (block.type === 'bullet') return `- ${text}`
      if (block.type === 'ordered') return `${block.marker} ${text}`
      return text
    })
    .join('\n')
}

/** Returns a safe href for a user-entered link, or undefined if unusable. */
export function safeLinkHref(value?: string): string | undefined {
  const raw = value?.trim()
  if (!raw) return undefined
  if (/^(https?:\/\/|mailto:)/i.test(raw)) return raw
  if (/^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(raw)) return `https://${raw}`
  return undefined
}
