const INTERNAL_ORIGIN = 'http://ceewe.local'

/**
 * Only allow same-origin relative paths after sign-in. Rejects protocol-
 * relative values such as `//evil.example` and backslash variants.
 */
export function safeNextPath(
  value: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) {
    return fallback
  }
  if (value.includes('\\')) return fallback

  try {
    const resolved = new URL(value, INTERNAL_ORIGIN)
    if (resolved.origin !== INTERNAL_ORIGIN) return fallback
    return `${resolved.pathname}${resolved.search}${resolved.hash}`
  } catch {
    return fallback
  }
}
