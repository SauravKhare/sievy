import { getSessionCookie } from 'better-auth/cookies'
import { NextResponse, type NextRequest } from 'next/server'

/**
 * Optimistic early redirect only. `getSessionCookie` checks that a Better Auth
 * session cookie is present, not that the session is valid; the protected
 * layout still verifies the real session on the server.
 */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next()

  const url = request.nextUrl.clone()
  url.pathname = '/sign-in'
  url.search = ''
  url.searchParams.set(
    'next',
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  )
  return NextResponse.redirect(url)
}

export const config = {
  matcher: [
    '/onboarding/:path*',
    '/dashboard/:path*',
    '/jobs/:path*',
    '/editor/:path*',
    '/resume/:path*',
    '/companies/:path*',
    '/settings/:path*',
  ],
}
