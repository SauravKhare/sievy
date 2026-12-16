'use client'

import { useEffect } from 'react'

const LEGACY_ACCOUNT_KEY = 'seewe_account'
const LEGACY_SESSION_COOKIE = 'seewe_session'

/**
 * Removes only the obsolete Phase 1 auth artifacts. It never reads them for
 * authentication and never touches `seewe-store` or other application data.
 */
export function LegacyAuthCleanup() {
  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_ACCOUNT_KEY)
    } catch {
      // Storage may be unavailable; there is nothing to clean in that case.
    }

    try {
      const hasLegacyCookie = document.cookie
        .split(';')
        .some((part) => part.trim().startsWith(`${LEGACY_SESSION_COOKIE}=`))
      if (hasLegacyCookie) {
        document.cookie = `${LEGACY_SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`
      }
    } catch {
      // Cookie access can be restricted; the legacy cookie is ignored anyway.
    }
  }, [])

  return null
}
