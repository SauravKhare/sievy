import { cn } from '@/lib/utils'

/** The app mark: a small folded-page glyph on the warm gold tile. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'bg-gold text-night inline-flex items-center justify-center rounded-[8px] shadow-xs',
        className ?? 'size-6',
      )}
    >
      <svg
        viewBox="0 0 16 16"
        className="size-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 1.9h5.4L12.1 4.6v9.5H4z" />
        <path d="M9.4 1.9v2.7h2.7" />
        <path d="M6 8h4M6 10.4h2.8" />
      </svg>
    </span>
  )
}
