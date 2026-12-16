import { createAuthClient } from 'better-auth/react'

/**
 * Browser auth client. Calls are same-origin and always hit Better Auth's
 * `/api/auth/*` handler; no secret or base URL is hardcoded here.
 */
export const authClient = createAuthClient()
