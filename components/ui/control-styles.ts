/**
 * Shared visual recipe for every editable form control. Inputs, selects,
 * combobox triggers, date pickers, and markdown editors compose these tokens
 * so their height, border, fill, radius, and focus treatment cannot drift.
 */
export const controlSurface =
  'border-input bg-field placeholder:text-muted-foreground hover:border-line-strong focus-visible:border-ring focus-visible:ring-ring-soft disabled:bg-disabled aria-invalid:border-destructive aria-invalid:ring-destructive-ring aria-invalid:ring-2 w-full min-w-0 rounded-lg border text-base transition-colors outline-none focus-visible:ring-3 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60 md:text-sm'

export const controlHeight = 'h-10 px-3 py-2'
