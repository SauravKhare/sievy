import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { auth } from './auth'

/** Server-verified Better Auth session, or null when unauthenticated/expired. */
export async function getServerSession() {
  return auth.api.getSession({ headers: await headers() })
}

/** Server-side authorization boundary used by protected layouts and routes. */
export async function requireServerSession() {
  const session = await getServerSession()
  if (!session) redirect('/sign-in')
  return session
}
