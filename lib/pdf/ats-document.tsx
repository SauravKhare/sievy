import {
  Document,
  Font,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
  pdf,
} from '@react-pdf/renderer'

import {
  buildResumeVisual,
  type ResumeHeader,
  type VisualEntry,
  type VisualSection,
} from '@/lib/resume'
import {
  parseInline,
  parseMarkdown,
  safeLinkHref,
  type InlineSegment,
} from '@/lib/markdown'
import type { HeaderFieldVisibility, TailoredResumeData } from '@/lib/types'

// Resolve the font files from the public dir in the browser and from disk when
// rendering on the server (Phase 2's `renderToBuffer`), so preview and export
// share one document.
const FONT_BASE =
  typeof window === 'undefined' ? `${process.cwd()}/public/fonts` : '/fonts'

Font.register({
  family: 'Liberation Serif',
  fonts: [
    { src: `${FONT_BASE}/liberation-serif-regular.ttf`, fontWeight: 400 },
    { src: `${FONT_BASE}/liberation-serif-bold.ttf`, fontWeight: 700 },
    {
      src: `${FONT_BASE}/liberation-serif-italic.ttf`,
      fontWeight: 400,
      fontStyle: 'italic',
    },
    {
      src: `${FONT_BASE}/liberation-serif-bold-italic.ttf`,
      fontWeight: 700,
      fontStyle: 'italic',
    },
  ],
})

// Match the reference template: wrap at spaces, never break words.
Font.registerHyphenationCallback((word) => [word])

const INK = '#000000'
const BODY = 10.3

const styles = StyleSheet.create({
  page: {
    paddingVertical: 42,
    paddingHorizontal: 46,
    fontFamily: 'Liberation Serif',
    fontSize: BODY,
    lineHeight: 1.36,
    color: INK,
  },
  header: {
    marginBottom: 11,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  name: {
    fontSize: 22,
    fontWeight: 700,
    lineHeight: 1,
  },
  phone: {
    fontSize: 10,
  },
  secondRow: {
    marginTop: 3,
  },
  headline: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  email: {
    fontSize: 10,
  },
  links: {
    fontSize: 9.6,
    marginTop: 2.5,
  },
  section: {
    marginBottom: 4,
  },
  heading: {
    fontSize: 11.5,
    fontWeight: 700,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  rule: {
    borderBottomWidth: 0.9,
    borderBottomColor: INK,
    marginTop: 1.5,
    marginBottom: 2.5,
  },
  entry: {
    marginBottom: 2.5,
  },
  lead: {
    fontSize: 10.5,
    fontWeight: 700,
  },
  sub: {
    fontSize: 10,
    fontStyle: 'italic',
  },
  meta: {
    fontSize: 10,
  },
  metaItalic: {
    fontSize: 10,
    fontStyle: 'italic',
  },
  rich: {
    fontSize: BODY,
  },
  bold: {
    fontWeight: 700,
  },
  italic: {
    fontStyle: 'italic',
  },
  underline: {
    textDecoration: 'underline',
  },
  link: {
    textDecoration: 'underline',
    color: INK,
  },
  bulletRow: {
    flexDirection: 'row',
    paddingLeft: 3.4,
    marginTop: 0.5,
  },
  bulletMarker: {
    width: 11,
    fontSize: 10,
  },
  bulletText: {
    flex: 1,
    fontSize: BODY,
  },
  inlineLabel: {
    fontWeight: 700,
    fontSize: BODY,
  },
})

function PdfInline({ segments }: { segments: InlineSegment[] }) {
  return (
    <>
      {segments.map((segment, index) => {
        const style = [
          styles.rich,
          segment.bold ? styles.bold : undefined,
          segment.italic ? styles.italic : undefined,
          segment.underline ? styles.underline : undefined,
        ]
        const href = segment.link ? safeLinkHref(segment.link) : undefined
        if (href) {
          return (
            <Link key={index} src={href} style={styles.link}>
              {segment.text}
            </Link>
          )
        }
        return (
          <Text key={index} style={style}>
            {segment.text}
          </Text>
        )
      })}
    </>
  )
}

function RichText({ value }: { value: string }) {
  return (
    <Text style={styles.rich}>
      <PdfInline segments={parseInline(value)} />
    </Text>
  )
}

function MarkdownBlock({ value }: { value: string }) {
  const blocks = parseMarkdown(value)
  return (
    <>
      {blocks.map((block, index) => {
        if (block.type === 'bullet' || block.type === 'ordered') {
          return (
            <View key={index} style={styles.bulletRow} wrap>
              <Text style={styles.bulletMarker}>
                {block.type === 'bullet' ? '•' : block.marker}
              </Text>
              <Text style={styles.bulletText}>
                <PdfInline segments={block.segments} />
              </Text>
            </View>
          )
        }
        return (
          <Text key={index} style={styles.rich}>
            <PdfInline segments={block.segments} />
          </Text>
        )
      })}
    </>
  )
}

function Entry({ entry }: { entry: VisualEntry }) {
  const hasHeadRow = Boolean(entry.lead || entry.leadRight)
  const hasSubRow = Boolean(entry.sub || entry.subRight)

  return (
    <View style={styles.entry} wrap>
      {hasHeadRow ? (
        <View style={styles.row}>
          {entry.lead ? <Text style={styles.lead}>{entry.lead}</Text> : null}
          {entry.leadRight ? (
            <Text style={styles.meta}>{entry.leadRight}</Text>
          ) : null}
        </View>
      ) : null}
      {hasSubRow ? (
        <View style={styles.row}>
          {entry.sub ? <Text style={styles.sub}>{entry.sub}</Text> : null}
          {entry.subRight ? (
            <Text style={styles.metaItalic}>{entry.subRight}</Text>
          ) : null}
        </View>
      ) : null}
      {entry.inline ? (
        <Text style={styles.rich}>
          <Text style={styles.inlineLabel}>{entry.inline.label}:</Text>{' '}
          {entry.inline.value}
        </Text>
      ) : null}
      {entry.markdown ? <MarkdownBlock value={entry.markdown} /> : null}
      {entry.lines?.map((line, index) => (
        <RichText key={index} value={line} />
      ))}
    </View>
  )
}

function Section({ section }: { section: VisualSection }) {
  return (
    <View style={styles.section} wrap>
      <Text style={styles.heading}>{section.heading}</Text>
      <View style={styles.rule} />
      {section.entries.map((entry, index) => (
        <Entry key={index} entry={entry} />
      ))}
    </View>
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
  const secondRow = [
    fields.headline ? header.headline : '',
    fields.location ? header.location : '',
  ]
    .filter(Boolean)
    .join(' | ')

  return (
    <View style={styles.header}>
      <View style={styles.row}>
        {header.name ? <Text style={styles.name}>{header.name}</Text> : null}
        {fields.phone && header.phone ? (
          <Text style={styles.phone}>Mobile: {header.phone}</Text>
        ) : null}
      </View>
      {secondRow || (fields.email && header.email) ? (
        <View style={[styles.row, styles.secondRow]}>
          <Text style={styles.headline}>{secondRow}</Text>
          {fields.email && header.email ? (
            <Text style={styles.email}>Email: {header.email}</Text>
          ) : null}
        </View>
      ) : null}
      {links ? <Text style={styles.links}>{links}</Text> : null}
    </View>
  )
}

/** Single-column Liberation Serif resume shared by preview and download. */
export function AtsDocument({
  data,
  fileName,
}: {
  data: TailoredResumeData
  fileName?: string
}) {
  const doc = buildResumeVisual(data)

  return (
    <Document
      title={fileName?.replace(/\.pdf$/i, '')}
      author={doc.header.name || undefined}
      subject="Tailored resume"
      creator="Sievy"
    >
      <Page size="A4" style={styles.page}>
        <Header header={doc.header} fields={doc.headerFields} />
        {doc.sections.map((section) => (
          <Section key={section.key} section={section} />
        ))}
      </Page>
    </Document>
  )
}

function safeFileName(name: string): string {
  const trimmed = name.trim() || 'resume.pdf'
  return /\.pdf$/i.test(trimmed) ? trimmed : `${trimmed}.pdf`
}

/**
 * Renders the document in the browser and hands it to the user as a file.
 * Phase 2 reuses `AtsDocument` with `renderToBuffer` on the server.
 */
export async function downloadResumePdf(
  data: TailoredResumeData,
  fileName: string,
): Promise<void> {
  const name = safeFileName(fileName)
  const blob = await pdf(<AtsDocument data={data} fileName={name} />).toBlob()
  const url = URL.createObjectURL(blob)
  try {
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = name
    anchor.rel = 'noreferrer'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 2_000)
  }
}
