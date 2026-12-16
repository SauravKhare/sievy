/** Curated currency list for money fields. */
export const CURRENCIES = [
  { code: 'USD', label: 'US dollar' },
  { code: 'EUR', label: 'Euro' },
  { code: 'GBP', label: 'British pound' },
  { code: 'INR', label: 'Indian rupee' },
  { code: 'CAD', label: 'Canadian dollar' },
  { code: 'AUD', label: 'Australian dollar' },
  { code: 'JPY', label: 'Japanese yen' },
  { code: 'SGD', label: 'Singapore dollar' },
  { code: 'AED', label: 'UAE dirham' },
  { code: 'CHF', label: 'Swiss franc' },
  { code: 'CNY', label: 'Chinese yuan' },
  { code: 'BRL', label: 'Brazilian real' },
] as const

const REGION_CURRENCY: Record<string, string> = {
  US: 'USD',
  GB: 'GBP',
  IN: 'INR',
  CA: 'CAD',
  AU: 'AUD',
  JP: 'JPY',
  SG: 'SGD',
  AE: 'AED',
  CH: 'CHF',
  CN: 'CNY',
  BR: 'BRL',
  DE: 'EUR',
  FR: 'EUR',
  ES: 'EUR',
  IT: 'EUR',
  NL: 'EUR',
  IE: 'EUR',
  PT: 'EUR',
  AT: 'EUR',
  BE: 'EUR',
  FI: 'EUR',
  GR: 'EUR',
}

/** Best-effort currency from the user's locale, defaulting to USD. */
export function detectCurrency(): string {
  if (typeof navigator === 'undefined') return 'USD'
  const languages = navigator.languages?.length
    ? navigator.languages
    : [navigator.language]
  for (const language of languages) {
    const region = language.split('-')[1]?.toUpperCase()
    if (region && REGION_CURRENCY[region]) return REGION_CURRENCY[region]
  }
  return 'USD'
}

/** The currency symbol for a code, falling back to the code itself. */
export function currencySymbol(code: string): string {
  try {
    const parts = new Intl.NumberFormat('en', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 0,
    }).formatToParts(0)
    return parts.find((part) => part.type === 'currency')?.value ?? code
  } catch {
    return code
  }
}

/** Formats a grouped number for display, e.g. 180000 -> "180,000". */
export function formatNumberInput(value: string): string {
  const digits = value.replace(/[^\d]/g, '')
  if (!digits) return ''
  return Number(digits).toLocaleString('en-US')
}
